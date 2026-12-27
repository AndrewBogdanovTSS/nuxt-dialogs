import { computed, createApp, createRenderer, defineComponent } from 'vue'
import type { Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createDialogs, defineDialog, useDialogs } from '../src/runtime'

const Confirm = defineComponent({ name: 'Confirm', props: { message: String } })
const Banner = defineComponent({ name: 'Banner', props: { text: String } })

const install = (options: Parameters<typeof createDialogs>[0] = { ssr: false }) => createApp({}).use(createDialogs(options))
type InstalledApp = ReturnType<typeof install>

const stackOf = (app: InstalledApp) => app.runWithContext(useDialogs).stack
const componentsOf = (app: InstalledApp): Component[] => stackOf(app).value.map(({ content }) => content.component)

/** A copy of the entry that has seen no app yet. */
const freshRuntime = async () => {
  vi.resetModules()
  return import('../src/runtime')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('defineDialog', () => {
  it('opens with its props and gives the result', async () => {
    const app = install()
    const result = defineDialog(Confirm).open({ message: 'Delete?' })
    const [entry] = stackOf(app).value
    expect(entry?.content).toMatchObject({ component: Confirm, props: { message: 'Delete?' } })
    entry?.resolve(true)
    expect(await result).toEqual({ status: 'resolved', value: true })
  })

  it('needs no app until it opens', async () => {
    vi.stubGlobal('window', {})
    const runtime = await freshRuntime()
    const confirm = runtime.defineDialog(Confirm)
    expect(() => confirm.open()).toThrow('createDialogs')
    const app = createApp({}).use(runtime.createDialogs())
    void confirm.open()
    expect(app.runWithContext(runtime.useDialogs).stack.value).toHaveLength(1)
  })

  it('says whether it is open, also when it was opened twice', () => {
    install()
    const confirm = defineDialog(Confirm)
    const isOpen = computed(() => confirm.isOpen)
    expect(isOpen.value).toBe(false)
    void confirm.open()
    void confirm.open()
    expect(isOpen.value).toBe(true)
    useDialogs().closeTop()
    expect(isOpen.value).toBe(true)
    useDialogs().closeTop()
    expect(isOpen.value).toBe(false)
  })

  it('close() dismisses each of its own dialogs with the reason `close`, and no other', async () => {
    const app = install()
    const confirm = defineDialog(Confirm)
    const same = defineDialog(Confirm)
    const results = [confirm.open(), confirm.open()]
    void same.open()
    confirm.close()
    expect(await Promise.all(results)).toEqual([
      { status: 'dismissed', reason: 'close' }, { status: 'dismissed', reason: 'close' }
    ])
    expect(stackOf(app).value.map(({ content }) => content.dialog)).toEqual([same])
    expect([confirm.isOpen, same.isOpen]).toEqual([false, true])
  })

  it('takes the options of open() over its own', () => {
    const app = install()
    const banner = defineDialog(Banner, { mode: 'detached' })
    void banner.open()
    void banner.open({}, { mode: 'stack' })
    expect(stackOf(app).value.map(({ mode }) => mode)).toEqual(['detached', 'stack'])
  })
})

describe('useDialogs', () => {
  it('opens a component without defineDialog', async () => {
    const app = install()
    const { open, stack } = useDialogs()
    const result = open(Banner, { text: 'Sale' }, { mode: 'detached' })
    expect(componentsOf(app)).toEqual([Banner])
    expect(stack.value[0]).toMatchObject({ mode: 'detached', content: { props: { text: 'Sale' } } })
    stack.value[0]?.dismiss('user')
    expect(await result).toEqual({ status: 'dismissed', reason: 'user' })
  })

  it('closes the top dialog or all of them', () => {
    const app = install()
    const { open, closeTop, closeAll } = useDialogs()
    for (const component of [Confirm, Banner, Confirm]) void open(component)
    closeTop()
    expect(componentsOf(app)).toEqual([Confirm, Banner])
    closeAll()
    expect(componentsOf(app)).toEqual([])
  })
})

describe('two apps', () => {
  it('a component opens dialogs in its own app', () => {
    const [one, two] = [install(), install()]
    const confirm = defineDialog(Confirm)
    void one.runWithContext(() => confirm.open())
    expect([componentsOf(one), componentsOf(two)]).toEqual([[Confirm], []])
    expect([one, two].map((app) => app.runWithContext(() => confirm.isOpen))).toEqual([true, false])
  })

  it('useDialogs() stays with the app it was called in', () => {
    const one = install()
    const { open } = one.runWithContext(useDialogs)
    const two = install()
    void open(Confirm)
    expect([componentsOf(one), componentsOf(two)]).toEqual([[Confirm], []])
  })

  it('outside a component, an event handler reaches the app that was installed last', () => {
    const [one, two] = [install(), install()]
    void defineDialog(Confirm).open()
    expect([componentsOf(one), componentsOf(two)]).toEqual([[], [Confirm]])
  })

  it('after that one unmounts, it reaches the app before it', () => {
    const one = install()
    const node = () => ({})
    const nothing = () => null
    const renderer = createRenderer<object, object>({
      createElement: node, createText: node, createComment: node, insert: nothing, remove: nothing, setText: nothing,
      setElementText: nothing, patchProp: nothing, parentNode: nothing, nextSibling: nothing
    })
    const two = renderer.createApp({ render: nothing }).use(createDialogs({ ssr: false }))
    two.mount({})
    two.unmount()
    void defineDialog(Confirm).open()
    expect(componentsOf(one)).toEqual([Confirm])
  })
})

describe('on the server', () => {
  const ssr = { status: 'dismissed', reason: 'ssr' }

  it('opens nothing, in a component and outside of one', async () => {
    const runtime = await freshRuntime()
    const app = createApp({}).use(runtime.createDialogs())
    const confirm = runtime.defineDialog(Confirm)
    expect(await app.runWithContext(() => confirm.open())).toEqual(ssr)
    expect(await confirm.open()).toEqual(ssr)
    expect(confirm.isOpen).toBe(false)
  })

  it('does not look for the anchor', async () => {
    const runtime = await freshRuntime()
    const app = createApp({}).use(runtime.createDialogs())
    const anchor = vi.fn()
    const confirm = runtime.defineDialog(Confirm, { anchor })
    expect(await app.runWithContext(() => confirm.open())).toEqual(ssr)
    expect(await confirm.open()).toEqual(ssr)
    expect(anchor).not.toHaveBeenCalled()
  })

  it('keeps no app for the next request', async () => {
    const runtime = await freshRuntime()
    createApp({}).use(runtime.createDialogs())
    vi.stubGlobal('window', {})
    expect(() => runtime.useDialogs()).toThrow('createDialogs')
  })
})

it('calls the listeners with the dialog', () => {
  const seen: unknown[] = []
  install({
    ssr: false,
    onOpen: ({ content }) => seen.push(content.component),
    onClose: ({ content }, result) => seen.push([content.component, result])
  })
  const confirm = defineDialog(Confirm)
  void confirm.open()
  confirm.close()
  expect(seen).toEqual([Confirm, [Confirm, { status: 'dismissed', reason: 'close' }]])
})
