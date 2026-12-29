import { computed, createApp, createRenderer, defineComponent } from 'vue'
import type { Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { provideSurfaces } from '../src/core/app'
import { createHoverboard, defineSurface, useSurfaces } from '../src/index'

const Confirm = defineComponent({ name: 'Confirm', props: { message: String } })
const Banner = defineComponent({ name: 'Banner', props: { text: String } })

const install = (options: Parameters<typeof createHoverboard>[0] = { ssr: false }) => createApp({}).use(createHoverboard(options))
type InstalledApp = ReturnType<typeof install>

const stackOf = (app: InstalledApp) => app.runWithContext(useSurfaces).stack
const componentsOf = (app: InstalledApp): Component[] => stackOf(app).value.map(({ content }) => content.component)

/** A copy of the entry that has seen no app yet. */
const freshCopy = async () => {
  vi.resetModules()
  return import('../src/index')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('defineSurface', () => {
  it('opens with its props and gives the result', async () => {
    const app = install()
    const result = defineSurface(Confirm).open({ message: 'Delete?' })
    const [entry] = stackOf(app).value
    expect(entry?.content).toMatchObject({ component: Confirm, props: { message: 'Delete?' } })
    entry?.resolve(true)
    expect(await result).toEqual({ status: 'resolved', value: true })
  })

  it('needs no app until it opens', async () => {
    vi.stubGlobal('window', new EventTarget())
    const copy = await freshCopy()
    const confirm = copy.defineSurface(Confirm)
    expect(() => confirm.open()).toThrow('createHoverboard')
    const app = createApp({}).use(copy.createHoverboard())
    void confirm.open()
    expect(app.runWithContext(copy.useSurfaces).stack.value).toHaveLength(1)
  })

  it('says whether it is open, also when it was opened twice', () => {
    install()
    const confirm = defineSurface(Confirm)
    const isOpen = computed(() => confirm.isOpen)
    expect(isOpen.value).toBe(false)
    void confirm.open()
    void confirm.open()
    expect(isOpen.value).toBe(true)
    useSurfaces().closeTop()
    expect(isOpen.value).toBe(true)
    useSurfaces().closeTop()
    expect(isOpen.value).toBe(false)
  })

  it('close() dismisses each of its own surfaces with the reason `close`, and no other', async () => {
    const app = install()
    const confirm = defineSurface(Confirm)
    const same = defineSurface(Confirm)
    const results = [confirm.open(), confirm.open()]
    void same.open()
    confirm.close()
    expect(await Promise.all(results)).toEqual([
      { status: 'dismissed', reason: 'close' }, { status: 'dismissed', reason: 'close' }
    ])
    expect(stackOf(app).value.map(({ content }) => content.surface)).toEqual([same])
    expect([confirm.isOpen, same.isOpen]).toEqual([false, true])
  })

  it('takes the options of open() over its own', () => {
    const app = install()
    const banner = defineSurface(Banner, { mode: 'detached' })
    void banner.open()
    void banner.open({}, { mode: 'stack' })
    expect(stackOf(app).value.map(({ mode }) => mode)).toEqual(['detached', 'stack'])
  })
})

it('reads a getter in the options each time the surface opens', () => {
  const app = install()
  let mode: 'stack' | 'detached' = 'stack'
  const confirm = defineSurface(Confirm, {
    get mode() {
      return mode
    }
  })
  mode = 'detached'
  void confirm.open()
  mode = 'stack'
  void confirm.open()
  expect(stackOf(app).value.map((entry) => entry.mode)).toEqual(['detached', 'stack'])
})

describe('with `once`', () => {
  it('a second open() opens nothing and gives the answer of the first', async () => {
    const [onOpen, onClose] = [vi.fn(), vi.fn()]
    const app = install({ ssr: false, onOpen, onClose })
    const confirm = defineSurface(Confirm, { once: true })
    const answers = [confirm.open({ message: 'first' }), confirm.open({ message: 'second' }, { mode: 'replace', presentation: false })]
    expect(stackOf(app).value.map(({ content, mode }) => [content.props, mode])).toEqual([[{ message: 'first' }, 'stack']])
    stackOf(app).value[0]?.resolve(true)
    expect(await Promise.all(answers)).toEqual([{ status: 'resolved', value: true }, { status: 'resolved', value: true }])
    expect([onOpen.mock.calls.length, onClose.mock.calls.length]).toEqual([1, 1])
    void confirm.open({ message: 'third' })
    expect(stackOf(app).value.map(({ content }) => content.props)).toEqual([{ message: 'third' }])
  })

  it('finds the open one below others, and leaves another surface with the same component alone', () => {
    const app = install()
    const confirm = defineSurface(Confirm, { once: true })
    void confirm.open()
    void defineSurface(Confirm, { once: true }).open()
    void defineSurface(Banner).open()
    void confirm.open()
    expect(componentsOf(app)).toEqual([Confirm, Confirm, Banner])
  })

  it('works by name, for a component without defineSurface(), and for one call', () => {
    const app = install({ ssr: false, surfaces: { confirm: defineSurface(Confirm, { once: true }) } })
    const open = app.runWithContext(useSurfaces).open as (what: string | Component, props?: object, options?: object) => Promise<unknown>
    for (let n = 0; n < 2; n++) {
      void open('confirm')
      void open(Banner, {}, { once: true })
    }
    expect(componentsOf(app)).toEqual([Confirm, Banner])
    void open('confirm', {}, { once: false })
    expect(componentsOf(app)).toEqual([Confirm, Banner, Confirm])
  })
})

describe('useSurfaces', () => {
  it('opens a component without defineSurface', async () => {
    const app = install()
    const { open, stack } = useSurfaces()
    const result = open(Banner, { text: 'Sale' }, { mode: 'detached' })
    expect(componentsOf(app)).toEqual([Banner])
    expect(stack.value[0]).toMatchObject({ mode: 'detached', content: { props: { text: 'Sale' } } })
    stack.value[0]?.dismiss('user')
    expect(await result).toEqual({ status: 'dismissed', reason: 'user' })
  })

  it('closes the top surface or all of them', () => {
    const app = install()
    const { open, closeTop, closeAll } = useSurfaces()
    for (const component of [Confirm, Banner, Confirm]) void open(component)
    closeTop()
    expect(componentsOf(app)).toEqual([Confirm, Banner])
    closeAll()
    expect(componentsOf(app)).toEqual([])
  })
})

describe('a surface with a name', () => {
  const setup = (options: Parameters<typeof createHoverboard>[0] = {}) => {
    const surfaces = { confirm: defineSurface(Confirm, { mode: 'detached' }), banner: defineSurface(Banner) }
    const app = install({ ssr: false, surfaces, ...options })
    return { app, surfaces, open: app.runWithContext(useSurfaces).open as (name: string, props?: object, options?: object) => Promise<unknown> }
  }

  it('opens with its props and its own options, and gives the result', async () => {
    const { app, surfaces, open } = setup()
    const result = open('confirm', { message: 'Delete?' })
    const [entry] = stackOf(app).value
    expect(entry).toMatchObject({ mode: 'detached', content: { component: Confirm, props: { message: 'Delete?' }, name: 'confirm' } })
    expect(entry?.content.surface).toBe(surfaces.confirm)
    expect([surfaces.confirm.isOpen, surfaces.banner.isOpen]).toEqual([true, false])
    entry?.resolve(true)
    expect(await result).toEqual({ status: 'resolved', value: true })
  })

  it('takes the options of open() over its own', () => {
    const { app, open } = setup()
    void open('confirm', {}, { mode: 'stack' })
    expect(stackOf(app).value.map(({ mode }) => mode)).toEqual(['stack'])
  })

  it('tells the listeners its name, however it opened, and a surface without one has none', () => {
    const seen: unknown[] = []
    const { surfaces, open } = setup({ onOpen: ({ content }) => seen.push(content.name), onClose: ({ content }) => seen.push(content.name) })
    void open('banner')
    surfaces.banner.close()
    void surfaces.banner.open()
    void defineSurface(Banner).open()
    void useSurfaces().open(Banner)
    expect(seen).toEqual(['banner', 'banner', 'banner', undefined, undefined])
  })

  it('stays with the app that useSurfaces() was called in', () => {
    const { app, open } = setup()
    const other = install()
    void open('banner')
    expect([componentsOf(app), componentsOf(other)]).toEqual([[Banner], []])
  })

  it('that nobody has registered is an error, and nothing opens', () => {
    const { app, open } = setup()
    expect(() => open('cart')).toThrow('no surface "cart"')
    expect(componentsOf(app)).toEqual([])
  })
})

describe('two apps', () => {
  it('a component opens surfaces in its own app', () => {
    const [one, two] = [install(), install()]
    const confirm = defineSurface(Confirm)
    void one.runWithContext(() => confirm.open())
    expect([componentsOf(one), componentsOf(two)]).toEqual([[Confirm], []])
    expect([one, two].map((app) => app.runWithContext(() => confirm.isOpen))).toEqual([true, false])
  })

  it('useSurfaces() stays with the app it was called in', () => {
    const one = install()
    const { open } = one.runWithContext(useSurfaces)
    const two = install()
    void open(Confirm)
    expect([componentsOf(one), componentsOf(two)]).toEqual([[Confirm], []])
  })

  it('outside a component, an event handler reaches the app that was installed last', () => {
    const [one, two] = [install(), install()]
    void defineSurface(Confirm).open()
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
    // Without the automatic host, which needs a page
    const two = renderer.createApp({ render: nothing })
    provideSurfaces(two, {})
    two.mount({})
    two.unmount()
    void defineSurface(Confirm).open()
    expect(componentsOf(one)).toEqual([Confirm])
  })
})

describe('on the server', () => {
  const ssr = { status: 'dismissed', reason: 'ssr' }

  it('opens nothing, in a component and outside of one', async () => {
    const copy = await freshCopy()
    const app = createApp({}).use(copy.createHoverboard())
    const confirm = copy.defineSurface(Confirm)
    expect(await app.runWithContext(() => confirm.open())).toEqual(ssr)
    expect(await confirm.open()).toEqual(ssr)
    expect(confirm.isOpen).toBe(false)
  })

  it('opens nothing by name, also when the call does not find its app', async () => {
    const copy = await freshCopy()
    const app = createApp({}).use(copy.createHoverboard({ surfaces: { confirm: copy.defineSurface(Confirm) } }))
    const open = (name: string) => (copy.useSurfaces().open as (name: string) => Promise<unknown>)(name)
    expect(await app.runWithContext(() => open('confirm'))).toEqual(ssr)
    expect(await open('confirm')).toEqual(ssr)
  })

  it('does not look for the anchor', async () => {
    const copy = await freshCopy()
    const app = createApp({}).use(copy.createHoverboard())
    const anchor = vi.fn()
    const confirm = copy.defineSurface(Confirm, { anchor })
    expect(await app.runWithContext(() => confirm.open())).toEqual(ssr)
    expect(await confirm.open()).toEqual(ssr)
    expect(anchor).not.toHaveBeenCalled()
  })

  it('leaves the router alone', async () => {
    const copy = await freshCopy()
    const router = { beforeEach: vi.fn(), afterEach: vi.fn(), isReady: vi.fn() }
    createApp({}).use(copy.createHoverboard({ router }))
    for (const call of Object.values(router)) expect(call).not.toHaveBeenCalled()
  })

  it('keeps no app for the next request', async () => {
    const copy = await freshCopy()
    createApp({}).use(copy.createHoverboard())
    vi.stubGlobal('window', new EventTarget())
    expect(() => copy.useSurfaces()).toThrow('createHoverboard')
  })
})

it('calls the listeners with the surface', () => {
  const seen: unknown[] = []
  install({
    ssr: false,
    onOpen: ({ content }) => seen.push(content.component),
    onClose: ({ content }, result) => seen.push([content.component, result])
  })
  const confirm = defineSurface(Confirm)
  void confirm.open()
  confirm.close()
  expect(seen).toEqual([Confirm, [Confirm, { status: 'dismissed', reason: 'close' }]])
})
