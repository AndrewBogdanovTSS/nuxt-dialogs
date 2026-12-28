/** An app without Nuxt: one call gives it the stack, the automatic host, and the end of its surfaces with a navigation. */
import { computed, createApp, createSSRApp, defineAsyncComponent, defineComponent, h, inject, onMounted, Suspense } from 'vue'
import type { App, Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter, RouterView, useRoute, useRouter } from 'vue-router'
import type { Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createHoverboard, defineSurface, setLeaving, SurfaceHost } from '../../src/index'
import type { HoverboardOptions, SurfaceResult } from '../../src/index'

const Note = defineComponent({
  props: { text: { type: String, default: 'note' } },
  emits: { resolve: (_answer: string) => true },
  setup: (props, { emit }) => () => h('section', { onClick: () => emit('resolve', props.text) }, [props.text, inject('shop', '')])
})
const note = defineSurface(Note)
const banner = defineSurface(Note, { closeOnNavigation: false })

let app: App
let root: HTMLElement
let router: Router
const complaints: unknown[] = []

const page = (text: string, more: () => unknown = () => null) => defineComponent({ setup: () => () => h('main', [h('h1', text), more() as null]) })
/** `address` is where the user comes in. */
const routerWith = (pages: Record<string, Component> = {}, address = '/') => {
  const history = createMemoryHistory()
  history.replace(address)
  return createRouter({
    history, routes: Object.entries({ '/': page('home'), '/there': page('there'), ...pages }).map(([path, component]) => ({ path, component }))
  })
}
const listen = (to: App) => {
  to.config.errorHandler = (error) => complaints.push(error)
  to.config.warnHandler = (warning) => complaints.push(warning)
  return to
}
const start = async (options: HoverboardOptions = { router }, view: Component = RouterView) => {
  app = listen(createApp({ render: () => h(view) })).use(router).use(createHoverboard(options))
  app.mount(root)
  await router.isReady()
}
const shown = () => [...document.querySelectorAll('section')].map(({ textContent }) => textContent)
const shows = (...expected: string[]) => vi.waitFor(() => expect(shown()).toEqual(expected), { interval: 10, timeout: 3000 })
const frame = () => new Promise(requestAnimationFrame)

beforeEach(() => {
  complaints.length = 0
  router = routerWith()
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app.unmount()
  vi.restoreAllMocks()
  root.remove()
  expect(complaints).toEqual([])
})

describe('one call', () => {
  it('shows the surfaces right in the body, with what the app provides, and gives the answer', async () => {
    await start()
    app.provide('shop', '!')
    const answer = note.open({ text: 'hello' })
    await shows('hello!')
    const section = document.querySelector<HTMLElement>('body > section')
    section?.click()
    expect(await answer).toEqual({ status: 'resolved', value: 'hello' })
    await shows()
  })

  it('takes the presentations and tells the hooks', async () => {
    const onClose = vi.fn<(entry: object, result: SurfaceResult) => void>()
    const Modal = defineComponent({ setup: (_, { slots }) => () => h('article', slots.default?.()) })
    await start({ router, onClose, presentations: { adaptive: Modal } })
    void note.open()
    await vi.waitFor(() => expect(document.querySelector('body > article > section')).not.toBeNull())
    note.close()
    expect(onClose.mock.calls.map(([, result]) => result)).toEqual([{ status: 'dismissed', reason: 'close' }])
  })

  it('works without a router, and a navigation closes nothing then', async () => {
    await start({})
    void note.open()
    await router.push('/there')
    expect(note.isOpen).toBe(true)
    await shows('note')
  })

  it('leaves the mount as it is, and a second one brings no second host', async () => {
    app = listen(createApp({ render: () => h('main') })).use(createHoverboard())
    expect(app.mount(root).$el).toBe(root.querySelector('main'))
    // Vue says that the app is there already
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    app.mount(root)
    expect(warn).toHaveBeenCalledOnce()
    void note.open()
    await shows('note')
  })

  it('says that it comes too late when the app has mounted already', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    app = listen(createApp({ render: () => h('main') }))
    app.mount(root)
    app.use(createHoverboard())
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[vue-hoverboard] createHoverboard() came after app.mount()'))
  })

  it('takes its surfaces along when the app goes', async () => {
    await start()
    const answer = note.open()
    await shows('note')
    app.unmount()
    expect(await answer).toEqual({ status: 'dismissed', reason: 'unmounted' })
    expect(shown()).toEqual([])
  })
})

describe('a navigation', () => {
  it('closes the surfaces, except those that stay', async () => {
    await start()
    const answer = note.open()
    void banner.open({ text: 'sale' })
    await shows('note', 'sale')
    await router.push('/there')
    expect(await answer).toEqual({ status: 'dismissed', reason: 'navigation' })
    await shows('sale')
  })

  it('closes nothing for a new query, or when the app refuses it', async () => {
    router.beforeEach(({ path }) => path !== '/there')
    await start()
    void note.open()
    await router.push('/?step=2')
    await router.push('/there')
    expect(router.currentRoute.value.fullPath).toBe('/?step=2')
    expect(note.isOpen).toBe(true)
  })

  it('closes nothing for a new query on an address with a slash at the end, as static hosts give it', async () => {
    router = routerWith({}, '/there/')
    await start()
    void note.open()
    await shows('note')
    await router.push({ query: { product: 1 } })
    // The router takes the slash away
    expect(router.currentRoute.value.fullPath).toBe('/there?product=1')
    expect(note.isOpen).toBe(true)
    await router.push('/')
    expect(note.isOpen).toBe(false)
  })

  it.each(['before', 'after'])('closes nothing when it only brings the first page, with the call %s the router', async (place) => {
    router = routerWith({}, '/there')
    app = listen(createApp({ render: () => h(RouterView) }))
    const call = createHoverboard({ router })
    if (place === 'before') app.use(call).use(router)
    else app.use(router).use(call)
    app.mount(root)
    void note.open()
    await router.isReady()
    await vi.waitFor(() => expect(root.textContent).toBe('there'))
    // On the page alone it could be one that is leaving
    expect(note.isOpen).toBe(true)
    await router.push('/')
    expect(note.isOpen).toBe(false)
  })

  it('closes them also after a first page that failed', async () => {
    router = routerWith({}, '/broken')
    router.beforeEach(({ path }) => {
      if (path === '/broken') throw new Error('broken')
    })
    router.onError(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(start()).rejects.toThrow('broken')
    await router.push('/')
    void note.open()
    await router.push('/there')
    expect(note.isOpen).toBe(false)
  })

  it('leaves open what the new page opens, and what a guard opens that came after the call', async () => {
    router = routerWith({ '/there': defineComponent({
      setup() {
        onMounted(() => void note.open({ text: 'of the page' }))
        return () => h('h1', 'there')
      }
    }) })
    await start()
    router.beforeEach(({ path }) => {
      if (path === '/there') void note.open({ text: 'of the guard' })
    })
    void note.open({ text: 'old' })
    await shows('old')
    await router.push('/there')
    await shows('of the guard', 'of the page')
  })

  it('is not heard any more when the app has gone', async () => {
    const stops: Array<ReturnType<typeof vi.fn>> = []
    const listenTo = () => {
      const stop = vi.fn<() => void>()
      stops.push(stop)
      return stop
    }
    const deaf = { beforeEach: listenTo, afterEach: listenTo, isReady: () => Promise.resolve() }
    await start({ router: deaf })
    await frame()
    app.unmount()
    expect(stops).toHaveLength(2)
    for (const stop of stops) expect(stop).toHaveBeenCalledOnce()
  })
})

describe('a surface that follows the query', () => {
  /** A setter that keeps the other parameters, as most do. */
  const Shop = defineComponent({
    setup() {
      const route = useRoute()
      const own = useRouter()
      const open = computed({
        get: () => Boolean(route.query.product),
        set: () => void own.push({ query: { ...route.query, product: undefined } })
      })
      return () => h('main', h(SurfaceHost, {
        surface: note, props: { text: `product ${String(route.query.product)}` }, open: open.value, 'onUpdate:open': (value: boolean) => { open.value = value }
      }))
    }
  })
  const visited: string[] = []
  const visit = async (view?: Component, next: Component = page('there')) => {
    router = routerWith({ '/shop': Shop, '/there': next }, '/shop?product=1&color=red')
    await start({ router }, view)
    await shows('product 1')
    visited.length = 0
    router.afterEach(({ fullPath }) => void visited.push(fullPath))
  }

  it('cleans the query when it closes', async () => {
    await visit()
    note.close()
    await shows()
    await vi.waitFor(() => expect(visited).toEqual(['/shop?color=red']))
  })

  it('starts no second navigation when the user leaves', async () => {
    await visit()
    await router.push('/there?from=shop')
    await shows()
    await frame()
    expect(visited).toEqual(['/there?from=shop'])
  })

  it('starts none either when `<Suspense>` keeps the old page, and the app says so with `setLeaving`', async () => {
    let load = () => {}
    const Slow = defineAsyncComponent(() => new Promise<Component>((resolve) => { load = () => resolve(page('there')) }))
    const View = defineComponent({
      setup: () => () => h(RouterView, null, {
        default: ({ Component }: { Component?: Component }) => Component && h(Suspense, {
          onPending: () => setLeaving(true), onResolve: () => setLeaving(false)
        }, { default: () => h('div', { key: router.currentRoute.value.path }, h(Component)) })
      })
    })
    await visit(View, defineComponent({ setup: () => () => h('div', h(Slow)) }))
    await router.push('/there?from=shop')
    await shows()
    await frame()
    expect(visited).toEqual(['/there?from=shop'])
    load()
    await vi.waitFor(() => expect(root.textContent).toBe('there'))
    await frame()
    expect(visited).toEqual(['/there?from=shop'])
  })
})

describe('the HTML of a server', () => {
  const create = (ssr: boolean) => {
    const own = routerWith({ '/': page('home', () => h(SurfaceHost, { surface: banner, props: { text: 'sale' }, open: true })) })
    return { own, created: listen(createSSRApp({ render: () => h(RouterView) })).use(own).use(createHoverboard({ router: own, ssr })) }
  }

  it('stays as it is, and the automatic host comes after the hydration', async () => {
    const { own: onServer, created } = create(true)
    await onServer.push('/')
    root.innerHTML = await renderToString(created)
    const section = root.querySelector('section')
    expect(section?.textContent).toBe('sale')

    const { own, created: inBrowser } = create(false)
    app = inBrowser
    router = own
    void app.runWithContext(() => note.open({ text: 'early' }))
    await own.isReady()
    await frame()
    expect(shown()).toEqual(['sale'])
    app.mount(root)
    expect(root.querySelector('section')).toBe(section)
    await shows('sale', 'early')
    expect(root.querySelectorAll('section')).toHaveLength(1)
  })
})
