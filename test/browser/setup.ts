/** An app for the tests in Chromium. Each test gets a new one. */
import { createApp, createSSRApp, defineComponent, h, shallowRef } from 'vue'
import type { App, Component, VNodeChild } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, expect, vi } from 'vite-plus/test'
import { AutomaticHost } from '../../src/core/dialog-host'
import { createDialogs } from '../../src/runtime'
import type { DialogsOptions } from '../../src/runtime'

declare module '../../src/core/types' {
  interface DialogPresentations { modal: true, panel: true }
  interface DialogBreakpoints { md: true, lg: true }
  interface DialogSizes { adaptive: 'md' | 'lg', modal: 'md', panel: 'md' | 'lg' }
}

/** Resolves with its answer, and shows its text. */
export const Ask = defineComponent({
  props: { text: { type: String, default: 'ask' } },
  emits: { resolve: (_answer: string) => true, dismiss: () => true },
  setup: (props, { emit }) => () => h('section', [
    h('button', { onClick: () => emit('resolve', props.text) }, props.text),
    h('button', { class: 'x', onClick: () => emit('dismiss') }, 'x')
  ])
})

export const Modal = defineComponent({
  emits: ['dismiss'],
  setup: (_, { emit, slots }) => () => h('article', [slots.default?.(), h('button', { class: 'close', onClick: () => emit('dismiss') })])
})

export const errors: unknown[] = []
/** What the package itself warns about. */
export const warnings: string[] = []
export let app: App
export let root: HTMLElement
export let style: HTMLStyleElement

const listen = (to: App) => {
  to.config.errorHandler = (error) => errors.push(error)
  to.config.warnHandler = (warning) => {
    if (warning.startsWith('[nuxt-dialogs]')) return void warnings.push(warning)
    // Vue says this after each error in `setup`
    if (!warning.includes('missing template or render function')) throw new Error(warning)
  }
}

interface StartOptions { mount?: boolean, page?: () => VNodeChild }

/** An app with the automatic host, and with a page when the test gives one. */
export const startWith = (options: DialogsOptions, { mount = true, page }: StartOptions = {}) => {
  const isMounted = shallowRef(mount)
  const host = () => isMounted.value ? h(AutomaticHost) : null
  app = createApp({ render: () => page ? [h('main', [page()]), host()] : host() }).use(createDialogs(options))
  listen(app)
  app.mount(root)
  return isMounted
}

/** A page that a server has rendered. Gives what the user sees before the app is there, and starts the app. */
export const serve = async (page: () => VNodeChild, options: DialogsOptions = {}, inBrowser = options) => {
  const create = (own: DialogsOptions) => {
    const created = createSSRApp({ render: () => h('main', [page()]) }).use(createDialogs(own))
    listen(created)
    return created
  }
  root.innerHTML = await renderToString(create({ ssr: true, ...options }))
  return () => {
    app = create({ ssr: false, ...inBrowser })
    app.mount(root)
  }
}

/** The same with one presentation for all dialogs, or with none. */
export const start = (presentation?: Component, options?: StartOptions) =>
  startWith(presentation ? { presentations: { adaptive: presentation } } : {}, options)

export const texts = () => [...root.querySelectorAll('section')].map((section) => section.firstElementChild?.textContent)
export const click = (selector: string) => root.querySelector<HTMLElement>(selector)?.click()
export const until = (check: () => void) => vi.waitFor(check, { interval: 10, timeout: 3000 })
export const shows = (...expected: string[]) => until(() => expect(texts()).toEqual(expected))
/** Its enter transition has ended. A dialog that closes before that may have nothing to fade out. */
export const rests = () => until(() => expect(root.querySelector('[class*=dialog-]')).toBeNull())
/** Not even a placeholder of a closed dialog is left. */
export const isEmpty = () => until(() => expect(root.innerHTML).toBe(''))

/** Settles when the transition begins, so that no test has to catch it in time. */
export const transition = (name: 'enter' | 'leave', selector: string) => new Promise<void>((resolve) => {
  root.addEventListener('transitionrun', ({ target }) => {
    if ((target as Element).matches(`${selector}.dialog-${name}-active`)) resolve()
  })
})

beforeEach(() => {
  errors.length = 0
  warnings.length = 0
  root = document.createElement('div')
  style = document.createElement('style')
  style.textContent = `
    .dialog-enter-active, .dialog-leave-active { transition: opacity 80ms }
    .dialog-enter-from, .dialog-leave-to { opacity: 0 }
  `
  document.body.append(style, root)
})

afterEach(() => {
  app.unmount()
  root.remove()
  style.remove()
})
