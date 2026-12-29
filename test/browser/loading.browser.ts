import { defineAsyncComponent, defineComponent, h, ref, watch } from 'vue'
import type { Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { page } from 'vite-plus/test/browser/context'
import { defineSurface, SurfaceHost, useSurfaceContext, useSurfaces } from '../../src/index'
import type { SurfaceContext, SurfaceOptions } from '../../src/index'
import { app, isEmpty, rests, root, serve, shows, start, startWith, style, texts, transition, until } from './setup'

const contexts = new Map<string, SurfaceContext>()

/** As big as its content, with a border around it. */
const Box = defineComponent({
  setup(_, { slots }) {
    const context = useSurfaceContext()
    return () => h('article', { style: 'width: fit-content; padding: 10px' }, [
      context.isLoading.value ? h('i', { style: 'display: block; width: 200px; height: 100px' }) : null, slots.default?.()
    ])
  }
})

const Content = defineComponent({
  props: { text: { type: String, default: 'content' } },
  setup(props) {
    contexts.set(props.text, useSurfaceContext())
    return () => h('section', { style: 'width: 200px; height: 100px' }, [h('b', props.text)])
  }
})

/** Its code comes with `load()`. */
const lazily = (component: Component) => {
  let load = () => {}
  const loader = vi.fn(() => new Promise<Component>((resolve) => { load = () => resolve(component) }))
  return { component: defineAsyncComponent(loader), loader, load: () => load() }
}

const frame = () => new Promise(requestAnimationFrame)

/** Every size that the window has had, frame by frame, until it stands still. */
const sizes = () => {
  const seen = new Set<string>()
  let isOver = false
  const look = () => {
    const box = root.querySelector('article')?.getBoundingClientRect()
    if (box) seen.add(`${box.width}x${box.height}`)
    if (!isOver) requestAnimationFrame(look)
  }
  look()
  return async () => {
    for (let n = 0; n < 3; n++) await frame()
    isOver = true
    return [...seen]
  }
}

describe('a surface whose code is loading', () => {
  it('comes in with its content, in its full size from the first frame on', async () => {
    start(Box)
    const { component, load } = lazily(Content)
    const stop = sizes()
    void defineSurface(component).open()
    for (let n = 0; n < 3; n++) await frame()
    expect(root.querySelector('article')).toBeNull()
    const enters = transition('enter', 'article')
    load()
    await enters
    await shows('content')
    expect(await stop()).toEqual(['220x120'])
  })

  it('waits for the data of an async setup too, each time it opens', async () => {
    let answer = () => {}
    const Slow = defineComponent({
      async setup() {
        await new Promise<void>((resolve) => { answer = resolve })
        return () => h(Content)
      }
    })
    start(Box)
    const slow = defineSurface(Slow)
    for (let round = 0; round < 2; round++) {
      const stop = sizes()
      void slow.open()
      await until(() => expect(slow.isLoading).toBe(true))
      await frame()
      expect(root.querySelector('article')).toBeNull()
      answer()
      await shows('content')
      expect(await stop()).toEqual(['220x120'])
      slow.close()
      await isEmpty()
    }
  })

  it('with `once`, opens one time for two clicks, and again while the first is leaving', async () => {
    start(Box)
    const { component, load } = lazily(Content)
    const lazy = defineSurface(component, { once: true })
    const first = lazy.open()
    await until(() => expect(lazy.isLoading).toBe(true))
    const second = lazy.open({ text: 'second' })
    load()
    await shows('content')
    await rests()
    const leaves = transition('leave', 'article')
    lazy.close()
    expect(await Promise.all([first, second])).toEqual([{ status: 'dismissed', reason: 'close' }, { status: 'dismissed', reason: 'close' }])
    await leaves
    expect(texts()).toEqual(['content'])
    void lazy.open({ text: 'again' })
    expect(lazy.isOpen).toBe(true)
    await shows('again')
  })

  it('says so in `isLoading`, until the content is there or the surface closes', async () => {
    start(Box)
    const { component, load } = lazily(Content)
    const lazy = defineSurface(component)
    expect(lazy.isLoading).toBe(false)
    void lazy.open()
    await until(() => expect(lazy.isLoading).toBe(true))
    lazy.close()
    expect(lazy.isLoading).toBe(false)
    await isEmpty()
    void lazy.open()
    await until(() => expect(lazy.isLoading).toBe(true))
    load()
    await shows('content')
    expect(lazy.isLoading).toBe(false)
  })

  it('never says so when there is nothing to load', async () => {
    start(Box)
    const eager = defineSurface(Content)
    const seen = vi.fn()
    watch(() => eager.isLoading, seen, { flush: 'sync' })
    void eager.open()
    await shows('content')
    expect(seen).not.toHaveBeenCalled()
  })

  it('loads the code of its presentation at the same time', async () => {
    const box = lazily(Box)
    const content = lazily(Content)
    startWith({ presentations: { adaptive: box.component } })
    const lazy = defineSurface(content.component)
    void lazy.open()
    await until(() => expect(box.loader).toHaveBeenCalledOnce())
    expect(content.loader).toHaveBeenCalledOnce()
    content.load()
    await frame()
    expect(texts()).toEqual([])
    expect(lazy.isLoading).toBe(true)
    box.load()
    await shows('content')
    expect(lazy.isLoading).toBe(false)
    expect(content.loader).toHaveBeenCalledOnce()
  })

  it('leaves the one below active until it comes in', async () => {
    start(Box)
    void defineSurface(Content).open({ text: 'below' })
    await shows('below')
    const below = contexts.get('below')!
    const seen: boolean[] = []
    watch(below.isActive, (isActive) => seen.push(isActive), { flush: 'sync' })
    const { component, load } = lazily(Content)
    const lazy = defineSurface(component)
    void lazy.open()
    await until(() => expect(lazy.isLoading).toBe(true))
    expect(below.isTop.value).toBe(false)
    expect(seen).toEqual([])
    load()
    await shows('below', 'content')
    expect(seen).toEqual([false])
    lazy.close()
    expect(seen).toEqual([false, true])
  })

  it('stands in the stack, so that `closeTop()` closes it', async () => {
    start(Box)
    const { component } = lazily(Content)
    const result = defineSurface(component).open()
    await frame()
    app.runWithContext(useSurfaces).closeTop()
    expect(await result).toEqual({ status: 'dismissed', reason: 'close' })
    await isEmpty()
  })
})

describe('with `whileLoading: \'show\'`', () => {
  const options: SurfaceOptions = { whileLoading: 'show' }

  it('the window comes in at once and knows that it is loading, so it can keep its size', async () => {
    start(Box)
    const { component, load } = lazily(Content)
    const lazy = defineSurface(component, options)
    const stop = sizes()
    const enters = transition('enter', 'article')
    void lazy.open()
    await enters
    expect(texts()).toEqual([])
    expect(root.querySelector('article i')).not.toBeNull()
    expect(lazy.isLoading).toBe(true)
    load()
    await shows('content')
    await until(() => expect(root.querySelector('article i')).toBeNull())
    expect(lazy.isLoading).toBe(false)
    expect(await stop()).toEqual(['220x120'])
  })

  it.each<[string, SurfaceOptions['whileLoading'], string]>([
    ['pixels', { minWidth: 200, minHeight: 100 }, '220x120'],
    ['CSS lengths', { minWidth: '200px', minHeight: 'min(100px, 50vh)' }, '220x120'],
    ['a height only', { minHeight: 100 }, '20x120'],
    ['a name', 'md', '220x120']
  ])('a size in %s holds the place of the content, with a presentation that knows nothing of it', async (_name, whileLoading, first) => {
    const Plain = defineComponent({
      setup: (_, { slots }) => () => h('article', { style: 'width: fit-content; padding: 10px' }, [h('header'), slots.default?.()])
    })
    startWith({ presentations: { adaptive: Plain }, sizes: { adaptive: { md: { minWidth: 200, minHeight: 100 } } } })
    const { component, load } = lazily(Content)
    const stop = sizes()
    const enters = transition('enter', 'article')
    void defineSurface(component).open({}, { whileLoading })
    await enters
    expect(texts()).toEqual([])
    load()
    await shows('content')
    expect(root.querySelectorAll('article > *')).toHaveLength(2)
    expect(await stop()).toEqual([...new Set([first, '220x120'])])
  })

  it('a size without a name is an error that changes nothing', async () => {
    startWith({ presentations: { adaptive: Box }, sizes: { adaptive: { md: { minWidth: 200 } } } })
    void defineSurface(Content).open({ text: 'below' })
    await shows('below')
    expect(() => defineSurface(Content).open({}, { mode: 'replace', whileLoading: 'lg' })).toThrow('no size "lg" for the presentation "adaptive"')
    expect(texts()).toEqual(['below'])
    expect(app.runWithContext(useSurfaces).stack.value).toHaveLength(1)
  })

  describe('one name has a size of its own in each presentation', () => {
    const names = { presentations: { modal: Box, panel: Box }, breakpoints: { lg: 1024 } }
    const sizes = { modal: { md: { minWidth: 500, minHeight: 300 } }, panel: { md: { minWidth: 100, minHeight: 50 }, lg: { minWidth: 1 } } }
    const width = () => root.querySelector('article')?.getBoundingClientRect().width

    afterEach(() => page.viewport(1200, 700))

    it.each([[1200, 520], [500, 120]])('at a screen of %i pixels', async (screen, expected) => {
      await page.viewport(screen, 700)
      startWith({ ...names, sizes })
      const { component } = lazily(defineComponent({ render: () => h('section') }))
      // Without the element that Box itself shows while it is loading, the placeholder decides
      style.textContent = 'article i { display: none !important }'
      void defineSurface(component, { presentation: { base: 'panel', lg: 'modal' }, whileLoading: 'md' }).open()
      await until(() => expect(width()).toBe(expected))
    })

    it('a presentation that has no such size is an error at every width', async () => {
      await page.viewport(500, 700)
      startWith({ ...names, sizes })
      const surface = defineSurface(Content, { presentation: { base: 'panel', lg: 'modal' }, whileLoading: 'lg' })
      expect(() => surface.open()).toThrow('no size "lg" for the presentation "modal"')
    })

    it('nothing around the surface needs no size', async () => {
      startWith({ ...names, sizes })
      const { component, load } = lazily(Content)
      void defineSurface(component, { presentation: { base: 'panel', lg: false }, whileLoading: 'md' }).open()
      for (let n = 0; n < 3; n++) await frame()
      expect(root.childElementCount).toBe(0)
      load()
      await shows('content')
    })
  })

  it.each<[string, SurfaceOptions['whileLoading']]>([['a size', { minWidth: 200 }], ['a name', 'md']])('without a presentation there is nothing to show before the content, with %s', async (_name, whileLoading) => {
    start()
    const { component, load } = lazily(Content)
    const lazy = defineSurface(component, { whileLoading })
    void lazy.open()
    for (let n = 0; n < 3; n++) await frame()
    expect(root.childElementCount).toBe(0)
    expect(lazy.isLoading).toBe(true)
    load()
    await shows('content')
    expect(lazy.isLoading).toBe(false)
  })

  it('the one below is not active any more', async () => {
    start(Box)
    void defineSurface(Content).open({ text: 'below' })
    await shows('below')
    const { component } = lazily(Content)
    void defineSurface(component, options).open()
    await until(() => expect(contexts.get('below')?.isActive.value).toBe(false))
  })
})

describe('a kept surface', () => {
  it.each(['hide', 'show', 'md'] as const)('that opens while its code loads comes in, and keeps its component after that, with `%s`', async (whileLoading) => {
    const { component, load } = lazily(Content)
    const lazy = defineSurface(component, { whileLoading })
    startWith({ presentations: { adaptive: Box }, sizes: { adaptive: { md: { minWidth: 200 } } } }, { page: () => h(SurfaceHost, { surface: lazy, keepMounted: true }) })
    await frame()
    expect(lazy.isLoading).toBe(false)
    void lazy.open({ text: 'one' })
    await until(() => expect(lazy.isLoading).toBe(true))
    const enters = transition('enter', 'article')
    load()
    await shows('one')
    if (whileLoading === 'hide') await enters
    const element = root.querySelector('section')
    expect(lazy.isLoading).toBe(false)
    lazy.close()
    await until(() => expect(root.querySelector('article')?.style.display).toBe('none'))
    void lazy.open({ text: 'two' }, { whileLoading: 'show' })
    await shows('two')
    expect(root.querySelector('section')).toBe(element)
  })

  it('from the server is not loading: its content is there', async () => {
    const isServer = ref(true)
    const { component, load } = lazily(Content)
    const [onServer, lazy] = [defineSurface(Content), defineSurface(component)]
    const begin = await serve(() => h(SurfaceHost, { surface: isServer.value ? onServer : lazy, open: true }), { presentations: { adaptive: Box } })
    isServer.value = false
    begin()
    await frame()
    expect(texts()).toEqual(['content'])
    expect(lazy.isOpen).toBe(true)
    expect(lazy.isLoading).toBe(false)
    load()
    await frame()
    expect(lazy.isLoading).toBe(false)
  })
})
