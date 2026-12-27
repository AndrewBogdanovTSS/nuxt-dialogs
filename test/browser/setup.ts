/** An app for the tests in Chromium. Each test gets a new one. */
import { createApp, defineComponent, h, shallowRef } from 'vue'
import type { App, Component, VNodeChild } from 'vue'
import { afterEach, beforeEach, expect, vi } from 'vite-plus/test'
import { AutomaticHost } from '../../src/core/dialog-host'
import { createDialogs } from '../../src/runtime'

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
export let app: App
export let root: HTMLElement
let style: HTMLStyleElement

/** An app with the automatic host, and with a page when the test gives one. */
export const start = (presentation?: Component, { mount = true, page }: { mount?: boolean, page?: () => VNodeChild } = {}) => {
  const isMounted = shallowRef(mount)
  const host = () => isMounted.value ? h(AutomaticHost, { presentation }) : null
  app = createApp({ render: () => page ? [h('main', [page()]), host()] : host() }).use(createDialogs())
  app.config.errorHandler = (error) => errors.push(error)
  app.config.warnHandler = (warning) => {
    // Vue says this after each error in `setup`
    if (!warning.includes('missing template or render function')) throw new Error(warning)
  }
  app.mount(root)
  return isMounted
}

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
