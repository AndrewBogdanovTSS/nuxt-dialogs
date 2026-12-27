import { createApp, defineAsyncComponent, defineComponent, h, onUnmounted, ref, shallowRef, Teleport } from 'vue'
import type { App, Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { StackHost } from '../../src/core/host'
import { createDialogs, defineDialog, useDialogs } from '../../src/runtime'

/** Resolves with its answer, and shows its text. */
const Ask = defineComponent({
  props: { text: { type: String, default: 'ask' } },
  emits: { resolve: (_answer: string) => true, dismiss: () => true },
  setup: (props, { emit }) => () => h('section', [
    h('button', { onClick: () => emit('resolve', props.text) }, props.text),
    h('button', { class: 'x', onClick: () => emit('dismiss') }, 'x')
  ])
})

const Modal = defineComponent({
  emits: ['dismiss'],
  setup: (_, { emit, slots }) => () => h('article', [slots.default?.(), h('button', { class: 'close', onClick: () => emit('dismiss') })])
})

const errors: unknown[] = []
let app: App
let root: HTMLElement
let style: HTMLStyleElement

/** An app that has nothing but the host. */
const start = (presentation?: Component, { mount = true } = {}) => {
  const isMounted = shallowRef(mount)
  app = createApp({
    setup() {
      const { stack } = useDialogs()
      return () => isMounted.value ? h(StackHost, { entries: stack.value, presentation }) : null
    }
  }).use(createDialogs())
  app.config.errorHandler = (error) => errors.push(error)
  app.config.warnHandler = (warning) => {
    // Vue says this after each error in `setup`
    if (!warning.includes('missing template or render function')) throw new Error(warning)
  }
  app.mount(root)
  return isMounted
}

const texts = () => [...root.querySelectorAll('section')].map((section) => section.firstElementChild?.textContent)
const click = (selector: string) => root.querySelector<HTMLElement>(selector)?.click()
const until = (check: () => void) => vi.waitFor(check, { interval: 10, timeout: 3000 })
const shows = (...expected: string[]) => until(() => expect(texts()).toEqual(expected))
/** Its enter transition has ended. A dialog that closes before that may have nothing to fade out. */
const rests = () => until(() => expect(root.querySelector('[class*=dialog-]')).toBeNull())
/** Not even a placeholder of a closed dialog is left. */
const isEmpty = () => until(() => expect(root.innerHTML).toBe(''))

/** Settles when the transition begins, so that no test has to catch it in time. */
const transition = (name: 'enter' | 'leave', selector: string) => new Promise<void>((resolve) => {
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

describe.each([['with a presentation', Modal], ['without a presentation', undefined]])('%s', (_name, presentation) => {
  const outermost = presentation ? 'article' : 'section'

  it('the promise settles at once, and the DOM leaves after the transition', async () => {
    start(presentation)
    const result = defineDialog(Ask).open()
    await shows('ask')
    expect(root.childElementCount).toBe(1)
    expect(root.firstElementChild?.matches(outermost)).toBe(true)
    await rests()
    const leaves = transition('leave', outermost)
    click('section button')
    expect(await result).toEqual({ status: 'resolved', value: 'ask' })
    expect(texts()).toEqual(['ask'])
    await leaves
    await isEmpty()
  })

  it('a dialog comes in with the transition', async () => {
    start(presentation)
    const enters = transition('enter', outermost)
    void defineDialog(Ask).open()
    await enters
    await rests()
  })

  it('keeps the component alive until the transition has ended', async () => {
    const unmounted = vi.fn()
    const Alive = defineComponent({
      setup() {
        onUnmounted(unmounted)
        return () => h('section', [h('b', 'alive')])
      }
    })
    start(presentation)
    const alive = defineDialog(Alive)
    void alive.open()
    await shows('alive')
    await rests()
    const leaves = transition('leave', outermost)
    alive.close()
    await leaves
    expect(unmounted).not.toHaveBeenCalled()
    await isEmpty()
    expect(unmounted).toHaveBeenCalledOnce()
  })

  it('a lazy component with an async setup opens and returns its value', async () => {
    const Slow = defineComponent({
      emits: { resolve: (_value: number) => true },
      async setup(_, { emit }) {
        await new Promise((resolve) => setTimeout(resolve, 20))
        return () => h('section', [h('button', { onClick: () => emit('resolve', 7) }, 'slow')])
      }
    })
    start(presentation)
    const result = defineDialog(defineAsyncComponent(() => Promise.resolve(Slow))).open()
    await shows('slow')
    click('section button')
    expect(await result).toEqual({ status: 'resolved', value: 7 })
    await isEmpty()
  })

  it('a dialog that closes while it loads goes away and never shows', async () => {
    let load: (component: Component) => void = () => {}
    const slow = defineDialog(defineAsyncComponent(() => new Promise<Component>((resolve) => {
      load = resolve
    })))
    start(presentation)
    const result = slow.open()
    await until(() => expect(slow.isOpen).toBe(true))
    await new Promise((resolve) => setTimeout(resolve, 20))
    slow.close()
    expect(await result).toEqual({ status: 'dismissed', reason: 'close' })
    await isEmpty()
    load(Ask)
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(root.childElementCount).toBe(0)
  })

  it.each([
    ['throws in setup', () => defineComponent({ setup() { throw new Error('broken') } })],
    ['has a child that throws', () => defineComponent({
      setup: () => () => h('section', h(defineComponent({ setup() { throw new Error('broken') } })))
    })],
    ['throws in its first render', () => defineComponent({ render() { throw new Error('broken') } })],
    ['rejects in an async setup', () => defineComponent({ async setup() { await Promise.resolve(); throw new Error('broken') } })],
    ['does not load', () => defineAsyncComponent(() => Promise.reject(new Error('broken')))]
  ])('a component that %s is dismissed with the reason `error`', async (_case, broken) => {
    start(presentation)
    const result = await defineDialog(broken()).open()
    expect(result).toMatchObject({ status: 'dismissed', reason: 'error', error: { message: 'broken' } })
    expect(errors).toMatchObject([{ message: 'broken' }])
    await isEmpty()
    void defineDialog(Ask).open({ text: 'the next one' })
    await shows('the next one')
  })

  it('a component that has shown and then fails to render is dismissed with the reason `error`', async () => {
    const isBroken = ref(false)
    const Late = defineComponent({
      setup: () => () => {
        if (isBroken.value) throw new Error('late')
        return h('section', [h('b', 'fine')])
      }
    })
    start(presentation)
    const result = defineDialog(Late).open()
    await shows('fine')
    isBroken.value = true
    expect(await result).toMatchObject({ status: 'dismissed', reason: 'error', error: { message: 'late' } })
    expect(errors[0]).toMatchObject({ message: 'late' })
    await isEmpty()
  })

  it('stays open when only a part of it fails to render', async () => {
    const isBroken = ref(false)
    const Part = defineComponent({
      setup: () => () => {
        if (isBroken.value) throw new Error('part')
        return h('i', 'part')
      }
    })
    const whole = defineDialog(defineComponent({ setup: () => () => h('section', [h('b', 'whole'), h(Part)]) }))
    start(presentation)
    void whole.open()
    await shows('whole')
    isBroken.value = true
    await vi.waitFor(() => expect(errors).toMatchObject([{ message: 'part' }]))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect([whole.isOpen, texts()]).toEqual([true, ['whole']])
  })

  it('three nested dialogs close one by one from the top', async () => {
    const Nested = defineComponent({
      props: { depth: { type: Number, required: true } },
      setup: (props) => () => h('section', [
        h('button', { onClick: () => void defineDialog(Nested as Component).open({ depth: props.depth + 1 }) }, String(props.depth))
      ])
    })
    start(presentation)
    void defineDialog(Nested).open({ depth: 1 })
    await shows('1')
    click('section button')
    await shows('1', '2')
    root.querySelectorAll('section')[1]?.querySelector('button')?.click()
    await shows('1', '2', '3')
    for (const left of [['1', '2'], ['1'], []]) {
      app.runWithContext(useDialogs).closeTop()
      await shows(...left)
    }
  })

  it('dismisses with the reason `user` when the dialog asks for it', async () => {
    start(presentation)
    const result = defineDialog(Ask).open()
    await shows('ask')
    click('.x')
    expect(await result).toEqual({ status: 'dismissed', reason: 'user' })
  })
})

it('dismisses with the reason `user` when the presentation asks for it', async () => {
  start(Modal)
  const result = defineDialog(Ask).open()
  await shows('ask')
  click('.close')
  expect(await result).toEqual({ status: 'dismissed', reason: 'user' })
  await isEmpty()
})

it('a presentation that has shown and then fails to render takes its dialog with it', async () => {
  const isBroken = ref(false)
  const Late = defineComponent({
    setup: (_, { slots }) => () => {
      if (isBroken.value) throw new Error('late')
      return h('article', slots.default?.())
    }
  })
  start(Late)
  const result = defineDialog(Ask).open()
  await shows('ask')
  isBroken.value = true
  expect(await result).toMatchObject({ status: 'dismissed', reason: 'error', error: { message: 'late' } })
  await isEmpty()
})

it('open() before the host mounts waits and then shows', async () => {
  const isMounted = start(Modal, { mount: false })
  const result = defineDialog(Ask).open()
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(root.childElementCount).toBe(0)
  isMounted.value = true
  await shows('ask')
  click('section button')
  expect(await result).toEqual({ status: 'resolved', value: 'ask' })
})

it('dismisses its dialogs with the reason `unmounted` when it unmounts', async () => {
  const isMounted = start(Modal)
  const result = defineDialog(Ask).open()
  await shows('ask')
  isMounted.value = false
  expect(await result).toEqual({ status: 'dismissed', reason: 'unmounted' })
  await until(() => expect(root.childElementCount).toBe(0))
})

it('adds no element, also when nothing is open', async () => {
  start()
  expect(root.childElementCount).toBe(0)
  const ask = defineDialog(Ask)
  void ask.open({ text: 'one' })
  void ask.open({ text: 'two' })
  await shows('one', 'two')
  expect([...root.children].map(({ localName }) => localName)).toEqual(['section', 'section'])
})

it('shows a new dialog while the last one is still leaving', async () => {
  start()
  const ask = defineDialog(Ask)
  void ask.open({ text: 'old' })
  await shows('old')
  await rests()
  const leaves = transition('leave', 'section')
  ask.close()
  void ask.open({ text: 'new' })
  await leaves
  expect(texts()).toEqual(['old', 'new'])
  const element = root.lastElementChild
  await shows('new')
  expect(root.firstElementChild).toBe(element)
})

it('never renders a dialog that closes in the same tick', async () => {
  const setup = vi.fn(() => () => h('section'))
  start()
  const brief = defineDialog(defineComponent({ setup }))
  void brief.open()
  brief.close()
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(setup).not.toHaveBeenCalled()
})

it('a dialog that opens while another one loads does not hide the failure of that one', async () => {
  let fail: (error: Error) => void = () => {}
  const Broken = defineComponent({ setup: () => new Promise<never>((_resolve, reject) => { fail = reject }) })
  start()
  const result = defineDialog(Broken).open()
  await until(() => expect(app.runWithContext(useDialogs).stack.value).toHaveLength(1))
  await new Promise((resolve) => setTimeout(resolve, 20))
  void defineDialog(Ask).open()
  await shows('ask')
  fail(new Error('late'))
  expect(await result).toMatchObject({ reason: 'error', error: { message: 'late' } })
  expect(errors).toMatchObject([{ message: 'late' }])
  expect(texts()).toEqual(['ask'])
})

it('an error after the dialog has shown leaves it open and goes to the app', async () => {
  const Failing = defineComponent({
    setup: () => () => h('section', [h('button', { onClick: () => { throw new Error('save') } }, 'save')])
  })
  start(Modal)
  const failing = defineDialog(Failing)
  void failing.open()
  await shows('save')
  click('section button')
  expect(errors).toMatchObject([{ message: 'save' }])
  expect(failing.isOpen).toBe(true)
})

it('takes a presentation without an element of its own out at once', async () => {
  const Portal = defineComponent({ setup: (_, { slots }) => () => h(Teleport, { to: 'body' }, h('article', { class: 'portal' }, slots.default?.())) })
  start(Portal)
  app.config.warnHandler = () => {}
  const ask = defineDialog(Ask)
  void ask.open()
  await until(() => expect(document.querySelector('.portal section')).not.toBeNull())
  ask.close()
  await until(() => expect(document.querySelector('.portal')).toBeNull())
})
