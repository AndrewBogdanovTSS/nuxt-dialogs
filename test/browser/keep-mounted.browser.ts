import { defineComponent, h, onMounted, onUnmounted, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { defineSurface, SurfaceHost, useSurfaceContext, useSurfaces } from '../../src/index'
import type { SurfaceContext } from '../../src/index'
import { app, errors, Modal, rests, root, start, transition, until } from './setup'

const mounted = vi.fn()
const unmounted = vi.fn()
let context: SurfaceContext | undefined

const Links = defineComponent({
  props: { items: { type: Array as () => string[], default: () => [] }, title: { type: String, default: 'menu' } },
  emits: { resolve: (_item: string) => true },
  setup(props, { emit }) {
    context = useSurfaceContext()
    onMounted(mounted)
    onUnmounted(unmounted)
    return () => h('section', [
      h('b', props.title), h('input'), ...props.items.map((item) => h('a', { href: item, onClick: (event: Event) => { event.preventDefault(); emit('resolve', item) } }, item))
    ])
  }
})

const links = defineSurface(Links)
const section = () => {
  const element = root.querySelector('section')
  if (!element) throw new Error('the surface is not in the page')
  return element
}
const title = () => section().querySelector('b')?.textContent
const isHidden = () => getComputedStyle(section()).display === 'none'
const hides = () => until(() => expect(isHidden()).toBe(true))
const showsUp = () => until(() => expect(isHidden()).toBe(false))
const kept = (props: object = {}) => () => h(SurfaceHost, { surface: links, keepMounted: true, props })
const stack = () => app.runWithContext(useSurfaces).stack.value

beforeEach(() => {
  mounted.mockClear()
  unmounted.mockClear()
})

describe('while it is closed', () => {
  it('is in the page with `display: none` on its root, and not in the stack', () => {
    start(undefined, { page: kept({ items: ['/a', '/b'] }) })
    expect([...section().querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(['/a', '/b'])
    expect(section().style.display).toBe('none')
    expect(stack()).toEqual([])
    expect(links.isOpen).toBe(false)
    expect([context?.open, context?.isTop, context?.isActive, context?.opener, context?.anchor].map((value) => value?.value))
      .toEqual([false, false, false, null, null])
  })

  it('follows the props of its host', async () => {
    const items = ref(['/a'])
    start(undefined, { page: () => kept({ items: items.value })() })
    items.value = ['/a', '/b']
    await until(() => expect(section().querySelectorAll('a')).toHaveLength(2))
    expect(isHidden()).toBe(true)
  })
})

describe('when it opens and closes', () => {
  it('keeps the same nodes and the same component', async () => {
    start(undefined, { page: kept({ items: ['/a'] }) })
    const element = section()
    for (const text of ['first', 'second']) {
      const result = links.open()
      await showsUp()
      await rests()
      expect(stack().map(({ level }) => level)).toEqual([1])
      expect([context?.open.value, context?.isActive.value, context?.level.value]).toEqual([true, true, 1])
      const input = element.querySelector('input')
      if (!input) throw new Error('no input')
      expect(input.value).toBe(text === 'first' ? '' : 'first')
      input.value = text
      const leaves = transition('leave', 'section')
      element.querySelector('a')?.click()
      expect(await result).toEqual({ status: 'resolved', value: '/a' })
      await leaves
      expect(context?.open.value).toBe(false)
      await hides()
    }
    expect(section()).toBe(element)
    expect(mounted).toHaveBeenCalledOnce()
    expect(unmounted).not.toHaveBeenCalled()
  })

  it('takes the props of open() over those of the host, and gives them back after the transition', async () => {
    start(undefined, { page: kept({ items: ['/a'], title: 'host' }) })
    expect(title()).toBe('host')
    void links.open({ title: 'opened' })
    await showsUp()
    expect(title()).toBe('opened')
    expect(section().querySelectorAll('a')).toHaveLength(1)
    await rests()
    const leaves = transition('leave', 'section')
    links.close()
    await leaves
    expect(title()).toBe('opened')
    await hides()
    await until(() => expect(title()).toBe('host'))
  })

  it('opens again while it is still leaving', async () => {
    start(undefined, { page: kept() })
    void links.open({ title: 'one' })
    await showsUp()
    await rests()
    const element = section()
    const leaves = transition('leave', 'section')
    links.close()
    await leaves
    void links.open({ title: 'two' })
    await until(() => expect(title()).toBe('two'))
    await rests()
    expect(isHidden()).toBe(false)
    expect(section()).toBe(element)
    expect(stack()).toHaveLength(1)
  })

  it('with a presentation, hides that', async () => {
    start(Modal, { page: kept() })
    const article = root.querySelector('article')
    expect(article?.style.display).toBe('none')
    expect(article?.contains(section())).toBe(true)
    void links.open()
    await until(() => expect(article?.style.display).toBe(''))
    links.close()
    await until(() => expect(article?.style.display).toBe('none'))
    expect(root.querySelector('article')).toBe(article)
  })
})

describe('one instance', () => {
  it('a second open() dismisses the first with the reason `replaced` and passes its props on', async () => {
    start(undefined, { page: kept() })
    const first = links.open({ title: 'one' })
    await showsUp()
    await rests()
    const element = section()
    void links.open({ title: 'two' })
    expect(stack()).toHaveLength(1)
    expect(await first).toEqual({ status: 'dismissed', reason: 'replaced' })
    await until(() => expect(title()).toBe('two'))
    expect(section()).toBe(element)
    expect(isHidden()).toBe(false)
    expect(root.querySelector('[class*=surface-leave]')).toBeNull()
    expect(links.isOpen).toBe(true)
  })

  it('with `once` the first stays, with what the user has typed', async () => {
    start(undefined, { page: kept() })
    const first = links.open({ title: 'one' })
    await showsUp()
    const input = section().querySelector('input')
    if (input) input.value = 'typed'
    const second = links.open({ title: 'two' }, { once: true })
    await rests()
    expect([title(), section().querySelector('input')?.value, stack().length]).toEqual(['one', 'typed', 1])
    links.close()
    expect(await Promise.all([first, second])).toEqual([{ status: 'dismissed', reason: 'close' }, { status: 'dismissed', reason: 'close' }])
  })

  it('holds in one tick, and before the host is there', async () => {
    const isPage = ref(false)
    start(undefined, { mount: false, page: () => isPage.value ? kept()() : null })
    const early = [links.open({ title: 'one' }), links.open({ title: 'two' })]
    isPage.value = true
    expect(await early[0]).toEqual({ status: 'dismissed', reason: 'replaced' })
    await until(() => expect(title()).toBe('two'))
    void links.open({ title: 'three' })
    void links.open({ title: 'four' })
    expect(await early[1]).toEqual({ status: 'dismissed', reason: 'replaced' })
    await until(() => expect(title()).toBe('four'))
    expect(stack()).toHaveLength(1)
  })

  it('with the mode `replace` it takes its own place, and leaves the surface below open', async () => {
    const below = defineSurface(Links)
    start(undefined, { page: kept() })
    void below.open({ title: 'below' })
    const first = links.open({ title: 'one' }, { mode: 'replace' })
    void below.open({ title: 'below again' })
    const second = links.open({ title: 'two' })
    void links.open({ title: 'three' }, { mode: 'replace' })
    expect(await Promise.all([first, second])).toEqual([{ status: 'dismissed', reason: 'replaced' }, { status: 'dismissed', reason: 'replaced' }])
    expect(stack().map(({ content }) => content.props)).toEqual([{ title: 'below again' }, { title: 'three' }])
  })

  it('leaves the same component alone when it is another surface', async () => {
    start(undefined, { page: kept() })
    const other = defineSurface(Links)
    void other.open({ title: 'other' })
    void links.open()
    await until(() => expect(root.querySelectorAll('section')).toHaveLength(2))
    expect([other.isOpen, links.isOpen]).toEqual([true, true])
  })

  it('remembers the first opener when it opens again from inside', async () => {
    const button = document.createElement('button')
    document.body.append(button)
    button.focus()
    start(undefined, { page: kept() })
    void links.open()
    await showsUp()
    section().querySelector('input')?.focus()
    void links.open({ title: 'again' })
    await until(() => expect(title()).toBe('again'))
    expect(context?.opener.value).toBe(button)
    button.remove()
  })
})

it('a surface at an element inside it renders inside it', async () => {
  const hint = defineSurface(defineComponent({ setup: () => () => h('i', 'hint') }))
  start(undefined, { page: kept({ items: ['/a'] }) })
  void links.open()
  await showsUp()
  const inner = hint.open({}, { anchor: section().querySelector('a') })
  await until(() => expect(section().querySelector('i')?.textContent).toBe('hint'))
  links.close()
  expect(await inner).toEqual({ status: 'dismissed', reason: 'unmounted' })
  await until(() => expect(section().querySelector('i')).toBeNull())
})

it('is dismissed with the reason `unmounted` when its host goes', async () => {
  const isPage = ref(true)
  start(undefined, { page: () => isPage.value ? kept()() : null })
  const result = links.open()
  await showsUp()
  isPage.value = false
  expect(await result).toEqual({ status: 'dismissed', reason: 'unmounted' })
  await until(() => expect(root.querySelector('section')).toBeNull())
})

it('a component that failed while it was closed is tried again when it opens', async () => {
  let isBroken = true
  const Fragile = defineComponent({
    setup() {
      if (isBroken) throw new Error('broken')
      return () => h('section', [h('b', 'fine')])
    }
  })
  const fragile = defineSurface(Fragile)
  start(undefined, { page: () => h(SurfaceHost, { surface: fragile, keepMounted: true }) })
  expect(errors).toMatchObject([{ message: 'broken' }])
  expect(await fragile.open()).toMatchObject({ status: 'dismissed', reason: 'error', error: { message: 'broken' } })
  isBroken = false
  void fragile.open()
  await until(() => expect(title()).toBe('fine'))
  expect(isHidden()).toBe(false)
})
