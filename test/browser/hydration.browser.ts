import { defineAsyncComponent, defineComponent, h, ref, watch } from 'vue'
import type { Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { defineSurface, SurfaceHost, useSurfaceContext } from '../../src/index'
import type { HoverboardOptions } from '../../src/index'
import { app, Ask, click, Modal, root, serve, shows, texts, transition, until, warnings } from './setup'

const setups = vi.fn()
const Menu = defineComponent({
  props: { items: { type: Array as () => string[], required: true } },
  setup(props) {
    setups()
    return () => h('nav', [h('input'), ...props.items.map((href) => h('a', { href }, href))])
  }
})
const menu = defineSurface(Menu)
const items = ['/shoes', '/shirts']

const ask = defineSurface(Ask)
const nav = () => root.querySelector('nav')
const section = () => root.querySelector('section')
const frame = () => new Promise(requestAnimationFrame)

/** A page with a surface that the server has at once, and the browser only after `load()`. */
const serveLazy = async (component: Component, host: object, options: HoverboardOptions, whileLoading?: 'hide' | 'show') => {
  let load = () => {}
  const pending = new Promise<Component>((resolve) => { load = () => resolve(component) })
  // Two of them: an async component loads once
  const [onServer, surface] = [Promise.resolve(component), pending].map((code) => defineSurface(defineAsyncComponent(() => code), { whileLoading }))
  let isServer = true
  const start = await serve(() => h(SurfaceHost, { surface: isServer ? onServer! : surface!, ...host }), options)
  isServer = false
  start()
  await frame()
  return { surface: surface!, load }
}

beforeEach(() => {
  setups.mockClear()
  // Where Vue reports what does not match
  for (const level of ['warn', 'error'] as const) vi.spyOn(console, level)
})

afterEach(() => {
  for (const level of ['warn', 'error'] as const) expect(console[level]).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe.each<[string, Component | undefined]>([['without a presentation', undefined], ['in a presentation', Modal]])('%s', (_name, adaptive) => {
  const names = adaptive ? { presentations: { adaptive } } : {}
  const box = () => root.querySelector<HTMLElement>(adaptive ? 'article' : 'section, nav')

  it('a kept surface keeps its nodes and its component until after the first opening', async () => {
    const start = await serve(() => h(SurfaceHost, { surface: menu, props: { items }, keepMounted: true }), names)
    const element = nav()
    expect(box()?.style.display).toBe('none')
    expect([...root.querySelectorAll('a')].map((link) => link.textContent)).toEqual(items)
    setups.mockClear()
    start()
    void menu.open({ items: ['/sale'] })
    await until(() => expect(box()?.style.display).toBe(''))
    await until(() => expect(nav()?.textContent).toBe('/sale'))
    expect(nav()).toBe(element)
    expect(setups).toHaveBeenCalledOnce()
  })

  it('a part of a kept surface can wait with its hydration until the surface opens', async () => {
    const itemsProp = { items: { type: Array as () => string[], required: true } } as const
    const Links = defineComponent({
      props: itemsProp,
      emits: ['resolve'],
      setup(props, { emit }) {
        setups()
        return () => h('nav', props.items.map((item) => h('a', { onClick: () => emit('resolve', item) }, item)))
      }
    })
    const large = defineSurface(defineComponent({
      props: itemsProp,
      emits: ['resolve'],
      setup(props, { emit }) {
        const { open } = useSurfaceContext()
        const hasOpened = new Promise<void>((resolve) => watch(open, (isOpen) => { if (isOpen) resolve() }, { immediate: true }))
        const Later = defineAsyncComponent({ loader: () => Promise.resolve(Links), hydrate: (hydrate) => { void hasOpened.then(hydrate) } })
        // The same function each time, as in a template. A new one would be a change, and that ends the waiting.
        const onResolve = (item: string) => emit('resolve', item)
        const later = () => h(Later, { items: props.items, onResolve })
        // Without a presentation the root of the content has the transition, and that is a change too
        return adaptive ? later : () => h('section', [later()])
      }
    }))
    const start = await serve(() => h(SurfaceHost, { surface: large, props: { items }, keepMounted: true }), names)
    const element = nav()
    setups.mockClear()
    start()
    await frame()
    await frame()
    expect(setups).not.toHaveBeenCalled()
    expect(nav()).toBe(element)
    const answer = large.open({ items })
    await until(() => expect(setups).toHaveBeenCalled())
    click('a')
    expect(await answer).toEqual({ status: 'resolved', value: '/shoes' })
    expect(setups).toHaveBeenCalledOnce()
    expect(nav()).toBe(element)
  })

  it.each([['', {}], [' and is kept', { keepMounted: true }]])('a surface that is open%s stays as it is, and leaves with its transition', async (_kept, more) => {
    const isOpen = ref(true)
    const opened = vi.fn()
    const start = await serve(
      () => h(SurfaceHost, { surface: ask, open: isOpen.value, 'onUpdate:open': (value: boolean) => { isOpen.value = value }, ...more }),
      { ...names, onOpen: opened }
    )
    const element = section()
    expect(texts()).toEqual(['ask'])
    expect(opened).not.toHaveBeenCalled()
    start()
    const enters = vi.fn()
    void transition('enter', adaptive ? 'article' : 'section').then(enters)
    for (let n = 0; n < 3; n++) {
      expect(box()?.className).toBe('')
      await frame()
    }
    expect(section()).toBe(element)
    expect(opened).toHaveBeenCalledOnce()
    expect(ask.isOpen).toBe(true)
    const leaves = transition('leave', adaptive ? 'article' : 'section')
    click('.x')
    await leaves
    expect(isOpen.value).toBe(false)
    await until(() => expect(root.querySelector('[class*=surface-]')).toBeNull())
    expect(enters).not.toHaveBeenCalled()
    const back = transition('enter', adaptive ? 'article' : 'section')
    isOpen.value = true
    await back
  })

  it.each(['hide', 'show'] as const)('a lazy surface that is open stays while its code loads, with `%s`', async (whileLoading) => {
    const { load } = await serveLazy(Ask, { open: true }, names, whileLoading)
    const element = section()
    expect(texts()).toEqual(['ask'])
    load()
    await frame()
    await frame()
    expect(section()).toBe(element)
    expect(box()?.className).toBe('')
    click('.x')
    await shows()
  })

  it.each(['hide', 'show'] as const)('a lazy kept surface that opens while its code loads comes in, with `%s`', async (whileLoading) => {
    const { surface, load } = await serveLazy(Menu, { props: { items }, keepMounted: true }, names, whileLoading)
    const element = nav()
    const enters = transition('enter', adaptive ? 'article' : 'nav')
    void surface.open({ items: ['/sale'] })
    await frame()
    // The window can come in with the content of the server
    expect(box()?.style.display).toBe(adaptive && whileLoading === 'show' ? '' : 'none')
    load()
    await enters
    expect(box()?.style.display).toBe('')
    expect(nav()).toBe(element)
    expect([...root.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['/sale'])
  })

  it.each(['hide', 'show'] as const)('a lazy kept surface that opens and closes while its code loads shows the props of its host again, with `%s`', async (whileLoading) => {
    const { surface, load } = await serveLazy(Menu, { props: { items }, keepMounted: true }, names, whileLoading)
    void surface.open({ items: ['/sale'] })
    await frame()
    surface.close()
    await frame()
    setups.mockClear()
    load()
    await until(() => expect(setups).toHaveBeenCalledOnce())
    await until(() => expect(box()?.style.display).toBe('none'))
    await until(() => expect([...root.querySelectorAll('a')].map((link) => link.textContent)).toEqual(items))
  })

  it('a surface that stands at an element of an open one renders inside it', async () => {
    const start = await serve(() => h(SurfaceHost, { surface: ask, open: true }), names)
    start()
    void defineSurface(Menu, { anchor: () => root.querySelector('.x') }).open({ items })
    await until(() => expect(box()?.contains(nav())).toBe(true))
  })
})

it.each([true, false])('a presentation whose code loads late finds the surface of the server, open there: %s', async (open) => {
  let load = () => {}
  // What it gets from the context is in the HTML too, and Vue does not correct that later
  const Layer = defineComponent({
    setup(_, { slots }) {
      const { level, open: isOpen } = useSurfaceContext()
      return () => h('article', { 'data-context': `${level.value} ${isOpen.value}` }, slots.default?.())
    }
  })
  const late = defineAsyncComponent(() => new Promise<Component>((resolve) => { load = () => resolve(Layer) }))
  const start = await serve(
    () => h(SurfaceHost, { surface: ask, keepMounted: true, open }), { presentations: { adaptive: Layer } }, { presentations: { adaptive: late } }
  )
  const element = section()
  const article = root.querySelector('article')
  start()
  if (!open) void ask.open({ text: 'now' })
  await frame()
  load()
  await until(() => expect(article?.style.display).toBe(''))
  await shows(open ? 'ask' : 'now')
  await until(() => expect(article?.dataset.context).toBe('1 true'))
  expect(section()).toBe(element)
  // Before Vue has taken it over, the button does nothing
  await until(() => {
    click('.x')
    expect(ask.isOpen).toBe(false)
  })
  await until(() => expect(article?.style.display).toBe('none'))
})

describe('the HTML of a presentation whose template takes the attributes itself', () => {
  const kept = (more = {}) => serve(() => h(SurfaceHost, { surface: ask, keepMounted: true, ...more }), { presentations: { adaptive: Modal } })
  const article = () => root.querySelector('article')

  it.each([['is on an element within', 'section'], ['is lost', undefined]])('is wrong for a closed surface when the style %s', async (_name, within) => {
    const start = await kept()
    // The server gives the style to the attributes, and a compiled template with `inheritAttrs: false` puts them elsewhere
    article()?.removeAttribute('style')
    if (within) root.querySelector(within)?.setAttribute('style', 'display:none')
    start()
    expect(warnings).toEqual([expect.stringContaining('attribute `style`')])
  })

  it('is right when the style is on the root, and an open surface has none', async () => {
    (await kept())()
    app.unmount()
    ;(await kept({ open: true }))()
    expect(article()?.style.display).toBe('')
    expect(warnings).toEqual([])
  })
})

it('a surface whose presentation depends on the width opens in the browser', async () => {
  const byWidth = defineSurface(Ask, { presentation: { base: 'panel', lg: 'modal' } })
  const start = await serve(
    () => h(SurfaceHost, { surface: byWidth, open: true }), { presentations: { panel: Modal, modal: Modal }, breakpoints: { lg: 1024 } }
  )
  expect(texts()).toEqual([])
  expect(warnings).toHaveLength(1)
  const enters = transition('enter', 'article')
  start()
  await enters
  expect(texts()).toEqual(['ask'])
  expect(warnings).toHaveLength(1)
})
