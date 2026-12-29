import { defineComponent, h, reactive, ref } from 'vue'
import type { Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { page } from 'vite-plus/test/browser/context'
import { defineSurface, SurfaceHost, useSurfaceContext, useSurfaces } from '../../src/index'
import { app, Ask, isEmpty, rests, root, shows, startWith, transition, until, warnings } from './setup'

const names: (string | null)[] = []

/** A presentation that shows its name and its title. */
const framed = (kind: string): Component => defineComponent({
  props: { title: { type: String, default: '' } },
  emits: ['dismiss'],
  setup(props, { emit, slots }) {
    names.push(useSurfaceContext().presentation.value)
    return () => h('article', { class: kind, title: props.title }, [slots.default?.(), h('input'), h('button', { class: 'close', onClick: () => emit('dismiss') })])
  }
})

const presentations = { adaptive: framed('adaptive'), modal: framed('modal'), panel: framed('panel') }
const breakpoints = { md: 600, lg: 1000 }
const begin = (more: Parameters<typeof startWith>[1] = {}) => startWith({ presentations, breakpoints }, more)

const ask = defineSurface(Ask)
const around = (text: string) => {
  const section = [...root.querySelectorAll('section')].find((element) => element.firstElementChild?.textContent === text)
  return section?.parentElement?.className.split(' ').filter((name) => !name.startsWith('surface-')).join(' ') || section?.parentElement?.localName
}
const input = () => {
  const element = root.querySelector('input')
  if (!element) throw new Error('no input')
  return element
}

beforeEach(async () => {
  names.length = 0
  await page.viewport(1200, 700)
})

afterEach(() => page.viewport(1200, 700))

describe('one name', () => {
  it('is `adaptive` without the option', async () => {
    begin()
    void ask.open()
    await shows('ask')
    expect(around('ask')).toBe('adaptive')
    expect(names).toEqual(['adaptive'])
  })

  it.each([['the app registers none', {}, undefined], ['it is false', { presentations }, false as const]])('stands for nothing around the surface when %s', async (_case, options, presentation) => {
    startWith(options)
    void ask.open({}, { presentation })
    await shows('ask')
    expect(root.firstElementChild?.localName).toBe('section')
  })

  it('comes from defineSurface, and open() wins', async () => {
    begin()
    const panel = defineSurface(Ask, { presentation: 'panel', presentationProps: { title: 'defined' } })
    void panel.open({ text: 'one' })
    void panel.open({ text: 'two' }, { presentation: 'modal' })
    void app.runWithContext(useSurfaces).open(Ask, { text: 'three' }, { presentation: 'panel', presentationProps: { title: 'open' } })
    await shows('one', 'two', 'three')
    expect(['one', 'two', 'three'].map(around)).toEqual(['panel', 'modal', 'panel'])
    expect([...root.querySelectorAll('article')].map(({ title }) => title)).toEqual(['defined', 'defined', 'open'])
    expect(names).toEqual(['panel', 'modal', 'panel'])
  })

  it('without a component is an error, and nothing opens', () => {
    begin()
    expect(() => ask.open({}, { presentation: 'drawer' as 'panel' })).toThrow('drawer')
    expect(() => ask.open({}, { presentation: { base: 'panel', lg: 'drawer' as 'panel' } })).toThrow('drawer')
    expect(() => ask.open({}, { presentation: { base: 'panel', xl: 'modal' } as never })).toThrow('xl')
    expect(ask.isOpen).toBe(false)
  })

  it('without a component leaves the surface open that it would replace', () => {
    begin()
    void ask.open()
    expect(() => ask.open({}, { mode: 'replace', presentation: 'drawer' as 'panel' })).toThrow('drawer')
    expect(ask.isOpen).toBe(true)
  })

  it('is its own for a surface inside another one', async () => {
    begin()
    void ask.open({ text: 'outer' }, { presentation: 'modal' })
    await shows('outer')
    void ask.open({ text: 'inner' }, { presentation: 'panel', anchor: root.querySelector('button') })
    await shows('outer', 'inner')
    expect(root.querySelector('.modal .panel section')).not.toBeNull()
  })

  it('with its look in CSS, a resize changes the look at once and keeps what was typed', async () => {
    const style = document.createElement('style')
    style.textContent = '.adaptive { position: fixed; inset: auto 0 0 } @media (min-width: 1000px) { .adaptive { inset: 100px auto auto 100px } }'
    document.head.append(style)
    await page.viewport(500, 700)
    begin()
    void ask.open()
    await shows('ask')
    const element = root.querySelector('.adaptive')
    input().value = 'typed'
    expect(element?.getBoundingClientRect().left).toBe(0)
    await page.viewport(1200, 700)
    await until(() => expect(element?.getBoundingClientRect().left).toBe(100))
    expect(root.querySelector('.adaptive')).toBe(element)
    expect(input().value).toBe('typed')
    style.remove()
  })
})

describe('names by breakpoint', () => {
  const both = defineSurface(Ask, { presentation: { base: 'panel', lg: 'modal' } })

  it.each([[500, 'panel'], [999, 'panel'], [1000, 'modal'], [1200, 'modal']])('at %i px it is `%s`', async (width, expected) => {
    await page.viewport(width, 700)
    begin()
    void both.open()
    await shows('ask')
    expect(around('ask')).toBe(expected)
    expect(names).toEqual([expected])
  })

  it.each([[500, 'section'], [700, '.panel'], [1200, '.modal']])('of three names and `false`, at %i px it is `%s`', async (width, expected) => {
    await page.viewport(width, 700)
    startWith({ presentations, breakpoints: { lg: 1000, md: 600 } })
    void ask.open({}, { presentation: { base: false, lg: 'modal', md: 'panel' } })
    await shows('ask')
    expect(root.firstElementChild?.matches(expected)).toBe(true)
  })

  it('`false` at a breakpoint is nothing around the surface, and not the base', async () => {
    begin()
    void ask.open({}, { presentation: { base: 'panel', lg: false } })
    await shows('ask')
    expect(root.firstElementChild?.localName).toBe('section')
  })

  it('stays while the surface is open, with what was typed, and the next one is new', async () => {
    await page.viewport(500, 700)
    begin()
    void both.open()
    await shows('ask')
    const element = input()
    element.value = 'typed'
    await page.viewport(1200, 700)
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(around('ask')).toBe('panel')
    expect(input()).toBe(element)
    expect(input().value).toBe('typed')
    both.close()
    await isEmpty()
    void both.open()
    await shows('ask')
    expect(around('ask')).toBe('modal')
  })
})

describe('in a `<SurfaceHost>`', () => {
  it('is the same', async () => {
    begin({ page: () => h(SurfaceHost, { surface: ask }) })
    void ask.open()
    await shows('ask')
    expect(root.querySelector('main > .adaptive section')).not.toBeNull()
  })

  it('a kept surface has one name, and hides that', async () => {
    const kept = defineSurface(Ask, { presentation: 'panel' })
    begin({ page: () => h(SurfaceHost, { surface: kept, keepMounted: true }) })
    const panel = root.querySelector<HTMLElement>('.panel')
    expect(panel?.style.display).toBe('none')
    expect(names).toEqual(['panel'])
    void kept.open()
    await until(() => expect(panel?.style.display).toBe(''))
    const leaves = transition('leave', '.panel')
    await until(() => expect(root.querySelector('[class*=surface-]')).toBeNull())
    kept.close()
    await leaves
    await until(() => expect(panel?.style.display).toBe('none'))
    expect(root.querySelector('.panel')).toBe(panel)
  })

  it('a kept surface can open with another one, and goes back to its own', async () => {
    const kept = defineSurface(Ask, { presentation: 'panel' })
    begin({ page: () => h(SurfaceHost, { surface: kept, keepMounted: true }) })
    void kept.open({}, { presentation: 'modal' })
    await until(() => expect(around('ask')).toBe('modal'))
    await until(() => expect(root.querySelector('[class*=surface-]')).toBeNull())
    kept.close()
    await until(() => expect(around('ask')).toBe('panel'))
    expect(root.querySelector<HTMLElement>('.panel')?.style.display).toBe('none')
  })

  it('with names by breakpoint it is not kept, and says so', async () => {
    const kept = defineSurface(Ask, { presentation: { base: 'panel', lg: 'modal' } })
    const isShown = ref(true)
    begin({ page: () => isShown.value ? h(SurfaceHost, { surface: kept, keepMounted: true }) : null })
    expect(root.querySelector('section')).toBeNull()
    expect(warnings.join()).toContain('keep-mounted')
    const first = kept.open({ text: 'one' })
    await shows('one')
    expect(around('one')).toBe('modal')
    void kept.open({ text: 'two' })
    expect(await first).toEqual({ status: 'dismissed', reason: 'replaced' })
  })
})

describe('the props of the window', () => {
  const panel = defineSurface(Ask, { presentation: 'panel', presentationProps: { title: 'defined', lang: 'en', dir: 'ltr' } })
  const frame = () => {
    const element = root.querySelector('article')
    if (!element) throw new Error('no window')
    return element
  }
  const given = () => ['title', 'lang', 'dir'].map((name) => frame().getAttribute(name))

  it('come from defineSurface, from the host and from open(), and the last one that has a prop wins', async () => {
    begin({ page: () => h(SurfaceHost, { surface: panel, presentationProps: { lang: 'fr', dir: 'rtl' } }) })
    void panel.open({}, { presentationProps: { dir: 'auto' } })
    await shows('ask')
    expect(given()).toEqual(['defined', 'fr', 'auto'])
    expect(app.runWithContext(useSurfaces).stack.value[0]?.content.presentation?.props).toEqual({ title: 'defined', lang: 'fr', dir: 'auto' })
  })

  it('merge without a host too, and `undefined` in open() takes one away', async () => {
    begin()
    void panel.open({}, { presentationProps: { lang: 'de', dir: undefined } })
    await shows('ask')
    expect(given()).toEqual(['defined', 'de', null])
  })

  it.each([
    ['open()', {}, (): void => void panel.open({}, { presentationProps: { dir: 'auto' } }), 'auto'],
    ['the model', { open: true }, () => {}, 'ltr'],
    ['open() of a kept one', { keepMounted: true }, (): void => void panel.open({}, { presentationProps: { dir: 'auto' } }), 'auto']
  ])('follow the host while the window is open through %s, and it stays the same window', async (_name, more, open, dir) => {
    const lang = ref('fr')
    begin({ page: () => h(SurfaceHost, { surface: panel, presentationProps: { lang: lang.value }, ...more }) })
    open()
    await until(() => expect(panel.isOpen).toBe(true))
    await rests()
    const element = frame()
    element.querySelector('input')!.value = 'typed'
    lang.value = 'es'
    await until(() => expect(given()).toEqual(['defined', 'es', dir]))
    expect(frame()).toBe(element)
    expect(input().value).toBe('typed')
    expect(names).toEqual(['panel'])
  })

  it('go back to those of defineSurface when the host takes its own away', async () => {
    const isWide = ref(true)
    begin({ page: () => h(SurfaceHost, { surface: panel, presentationProps: isWide.value ? { lang: 'fr' } : undefined }) })
    void panel.open()
    await until(() => expect(given()).toEqual(['defined', 'fr', 'ltr']))
    isWide.value = false
    await until(() => expect(given()).toEqual(['defined', 'en', 'ltr']))
  })

  it.each([['', {}], [' of a kept one', { keepMounted: true }]])('stay as they were until the leave transition%s has ended', async (_name, more) => {
    const lang = ref<string | undefined>('fr')
    begin({ page: () => h(SurfaceHost, { surface: panel, presentationProps: lang.value ? { lang: lang.value } : undefined, ...more }) })
    void panel.open({}, { presentationProps: { dir: 'auto' } })
    await until(() => expect(panel.isOpen).toBe(true))
    await rests()
    const leaves = transition('leave', '.panel')
    panel.close()
    lang.value = undefined
    await leaves
    expect(given()).toEqual(['defined', 'fr', 'auto'])
  })

  it('of a closed kept surface are those of its host, before it opens and after it has closed', async () => {
    const lang = ref('fr')
    begin({ page: () => h(SurfaceHost, { surface: panel, presentationProps: { lang: lang.value }, keepMounted: true }) })
    expect(given()).toEqual(['defined', 'fr', 'ltr'])
    lang.value = 'es'
    await until(() => expect(given()).toEqual(['defined', 'es', 'ltr']))
    void panel.open({}, { presentationProps: { lang: 'de' } })
    await until(() => expect(given()).toEqual(['defined', 'de', 'ltr']))
    await rests()
    panel.close()
    await until(() => expect(given()).toEqual(['defined', 'es', 'ltr']))
    expect(frame().style.display).toBe('none')
  })

  it('are read when the surface opens: a later change of the same object does not reach the open window', async () => {
    const own = reactive({ title: 'first' })
    const later = defineSurface(Ask, { presentation: 'panel', presentationProps: own })
    const lang = ref('fr')
    begin({ page: () => h(SurfaceHost, { surface: later, presentationProps: { lang: lang.value } }) })
    void later.open()
    await shows('ask')
    own.title = 'second'
    lang.value = 'es'
    await until(() => expect(frame().lang).toBe('es'))
    expect(frame().title).toBe('first')
    later.close()
    await until(() => expect(root.querySelector('article')).toBeNull())
    void later.open()
    await shows('ask')
    expect(frame().title).toBe('second')
  })

  it('come from a getter too, which is asked each time the surface opens', async () => {
    let title = 'first'
    const configured = defineSurface(Ask, { presentation: 'panel', get presentationProps() { return { title } } })
    begin({ page: () => h(SurfaceHost, { surface: configured }) })
    void configured.open()
    await shows('ask')
    expect(frame().title).toBe('first')
    configured.close()
    await until(() => expect(root.querySelector('article')).toBeNull())
    title = 'second'
    void configured.open()
    await shows('ask')
    expect(frame().title).toBe('second')
  })
})
