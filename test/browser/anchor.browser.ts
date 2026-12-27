import { defineComponent, h, ref, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { defineSurface, SurfaceHost, useSurfaceContext, useSurfaces } from '../../src/runtime'
import type { SurfaceContext, SurfaceOptions } from '../../src/runtime'
import { app, Ask, isEmpty, Modal, rests, root, shows, start, texts, transition, until } from './setup'

const contexts: SurfaceContext[] = []

/** A menu that remembers its context. */
const Menu = defineComponent({
  props: { text: { type: String, default: 'menu' } },
  setup(props) {
    contexts.push(useSurfaceContext())
    return () => h('section', [h('button', { class: 'item' }, props.text)])
  }
})

const ask = defineSurface(Ask)
const menu = defineSurface(Menu)
let button: HTMLButtonElement

const lastAnchor = () => contexts.at(-1)?.anchor.value

/** Opens a modal, and gives the button in it. */
const openModal = async (text = 'modal') => {
  const result = ask.open({ text })
  await until(() => expect(texts()).toContain(text))
  const inside = [...root.querySelectorAll('button')].find((element) => element.textContent === text)
  if (!inside) throw new Error('no button in the modal')
  return { inside, result }
}

beforeEach(() => {
  contexts.length = 0
  button = document.createElement('button')
  document.body.append(button)
})

afterEach(() => button.remove())

describe('the element', () => {
  it.each<[string, () => SurfaceOptions['anchor']]>([
    ['an element', () => button],
    ['a ref', () => shallowRef(button)],
    ['a getter', () => () => button]
  ])('can be %s', async (_kind, anchor) => {
    start()
    void menu.open({}, { anchor: anchor() })
    await shows('menu')
    expect(lastAnchor()).toBe(button)
  })

  it('can come from an event and from defineSurface', async () => {
    start()
    button.addEventListener('click', ({ currentTarget }) => void menu.open({ text: 'event' }, { anchor: currentTarget }))
    button.click()
    void defineSurface(Menu, { anchor: () => button }).open({ text: 'defined' })
    await shows('event', 'defined')
    expect(contexts.map(({ anchor }) => anchor.value)).toEqual([button, button])
  })

  it('stays the same until the surface closes', async () => {
    const anchor = shallowRef<HTMLElement>(button)
    start()
    void menu.open({}, { anchor })
    await shows('menu')
    anchor.value = document.body
    expect(lastAnchor()).toBe(button)
  })

  it.each<[string, () => SurfaceOptions['anchor']]>([
    ['there is none', () => undefined],
    ['the getter finds none', () => () => document.querySelector('#nowhere')],
    ['it is not in the page', () => document.createElement('button')],
    ['it is no element', () => window]
  ])('is null when %s, and the surface opens over the page', async (_case, anchor) => {
    start()
    void menu.open({}, { anchor: anchor() })
    await shows('menu')
    expect(lastAnchor()).toBeNull()
  })
})

describe('when the anchor goes away', () => {
  it('the surface is dismissed with the reason `unmounted`', async () => {
    start()
    const result = menu.open({}, { anchor: button })
    void ask.open({ text: 'other' })
    await shows('menu', 'other')
    button.remove()
    expect(await result).toEqual({ status: 'dismissed', reason: 'unmounted' })
    await shows('other')
  })

  it('also when an element around it goes', async () => {
    const isShown = ref(true)
    start(undefined, { page: () => isShown.value ? h('nav', h('a', { id: 'link' })) : null })
    const result = menu.open({}, { anchor: () => document.querySelector('#link') })
    await shows('menu')
    isShown.value = false
    expect(await result).toEqual({ status: 'dismissed', reason: 'unmounted' })
  })

  it('but not when it only moves', async () => {
    start()
    void menu.open({}, { anchor: button })
    await shows('menu')
    const place = document.createElement('div')
    document.body.append(place)
    place.append(button)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(menu.isOpen).toBe(true)
    place.remove()
    await until(() => expect(menu.isOpen).toBe(false))
  })
})

describe.each([['with a presentation', Modal, 'article'], ['without a presentation', undefined, 'section']])('an anchor inside a surface %s', (_name, presentation, outermost) => {
  it('the surface renders inside that one, at any depth', async () => {
    start(presentation)
    const { inside } = await openModal()
    void menu.open({}, { anchor: inside })
    await until(() => expect(root.querySelector(`${outermost} ${outermost} .item`)).not.toBeNull())
    void menu.open({ text: 'submenu' }, { anchor: root.querySelector('.item') })
    await until(() => expect(root.querySelector(`${outermost} ${outermost} ${outermost} .item`)?.textContent).toBe('submenu'))
    expect(root.childElementCount).toBe(1)
  })

  it('that one stays active, and closing the inner one leaves it open', async () => {
    start(presentation)
    const { inside } = await openModal()
    const result = menu.open({}, { anchor: inside })
    await shows('modal', 'menu')
    const { stack, closeTop } = app.runWithContext(useSurfaces)
    expect(stack.value.map(({ isTop, isActive }) => [isTop, isActive])).toEqual([[false, true], [true, true]])
    await rests()
    closeTop()
    expect(await result).toEqual({ status: 'dismissed', reason: 'close' })
    await shows('modal')
  })

  it('both leave together when that one closes', async () => {
    start(presentation)
    const { inside, result } = await openModal()
    const inner = menu.open({}, { anchor: inside })
    await shows('modal', 'menu')
    await rests()
    const leaves = transition('leave', outermost)
    inside.click()
    expect(await result).toEqual({ status: 'resolved', value: 'modal' })
    expect(await inner).toEqual({ status: 'dismissed', reason: 'unmounted' })
    await leaves
    await isEmpty()
  })

  it('the mode `replace` leaves that one open, and replaces another menu in it', async () => {
    start(presentation)
    const { inside } = await openModal()
    const first = menu.open({ text: 'first' }, { anchor: inside, mode: 'replace' })
    await shows('modal', 'first')
    void menu.open({ text: 'second' }, { anchor: inside, mode: 'replace' })
    expect(await first).toEqual({ status: 'dismissed', reason: 'replaced' })
    await shows('modal', 'second')
    expect(ask.isOpen).toBe(true)
  })

  it('counts as none when that one is closing', async () => {
    start(presentation)
    const { inside } = await openModal()
    await rests()
    ask.close()
    const result = menu.open({}, { anchor: inside })
    await shows('modal', 'menu')
    await shows('menu')
    expect(lastAnchor()).toBeNull()
    expect(menu.isOpen).toBe(true)
    menu.close()
    expect(await result).toEqual({ status: 'dismissed', reason: 'close' })
    await isEmpty()
  })
})

it('a surface without a presentation can render again around the one inside it', async () => {
  const items = ref(['a'])
  const List = defineComponent({ setup: () => () => h('section', items.value.map((item) => h('p', { key: item }, item))) })
  start()
  void defineSurface(List).open()
  await shows('a')
  void menu.open({}, { anchor: root.querySelector('p') })
  await shows('a', 'menu')
  const element = root.querySelector('.item')
  items.value = ['b', 'a', 'c']
  await until(() => expect(root.querySelectorAll('p')).toHaveLength(3))
  items.value = ['a']
  await until(() => expect(root.querySelectorAll('p')).toHaveLength(1))
  expect(root.querySelector('section > section .item')).toBe(element)
})

it('a surface with a `<SurfaceHost>` of its own renders there', async () => {
  start(undefined, { page: () => h('nav', h(SurfaceHost, { surface: menu })) })
  const { inside, result } = await openModal()
  const inner = menu.open({}, { anchor: inside })
  await until(() => expect(root.querySelector('nav .item')).not.toBeNull())
  expect(root.querySelectorAll('.item')).toHaveLength(1)
  inside.click()
  await result
  expect(await inner).toEqual({ status: 'dismissed', reason: 'unmounted' })
})
