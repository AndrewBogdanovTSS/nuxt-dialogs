import { defineAsyncComponent, defineComponent, h } from 'vue'
import type { Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { userEvent } from 'vite-plus/test/browser/context'
import { defineSurface, SurfaceHost } from '../../src/runtime'
import { Native, Reka } from './presentations'
import { Ask, isEmpty, rests, root, shows, start, texts, until } from './setup'

let before: HTMLButtonElement
let after: HTMLButtonElement

const ask = defineSurface(Ask)
const active = () => document.activeElement
/** The surface window with this text, from its root element on. */
const windowOf = (text: string) => {
  const section = [...root.querySelectorAll('section')].find((element) => element.firstElementChild?.textContent === text)
  const found = section?.closest('dialog, [role=dialog]')
  if (!found) throw new Error(`no surface with the text ${text}`)
  return found
}
const buttonIn = (text: string) => {
  const button = windowOf(text).querySelector<HTMLElement>('section button')
  if (!button) throw new Error(`no button in ${text}`)
  return button
}
const holds = (text: string) => until(() => expect(windowOf(text).contains(active())).toBe(true))
const isOn = (element: Element) => until(() => expect(active()).toBe(element))

/** Presses the key again and again, and gives every element that got the focus. */
const press = async (key: string, times: number) => {
  const seen = new Set<Element | null>()
  for (let count = 0; count < times; count++) {
    await userEvent.keyboard(key)
    seen.add(active())
  }
  return seen
}
const TAB = '{Tab}'
const BACK = '{Shift>}{Tab}{/Shift}'

beforeEach(() => {
  before = document.createElement('button')
  after = document.createElement('button')
  document.body.prepend(before)
  document.body.append(after)
  before.focus()
})

afterEach(() => {
  before.remove()
  after.remove()
})

describe.each<[string, Component]>([['native', Native], ['reka-ui', Reka]])('%s', (_name, presentation) => {
  it('a modal takes the focus, keeps it, and gives it back', async () => {
    start(presentation)
    void ask.open()
    await shows('ask')
    await holds('ask')
    for (const key of [TAB, BACK]) {
      const seen = await press(key, 5)
      expect(seen.has(before) || seen.has(after)).toBe(false)
      expect([...seen].some((element) => windowOf('ask').contains(element))).toBe(true)
    }
    ask.close()
    await isOn(before)
    await isEmpty()
    expect(active()).toBe(before)
  })

  it('a menu in a modal is reachable, and Tab does not leave the modal', async () => {
    start(presentation)
    void ask.open({ text: 'modal' })
    await shows('modal')
    await holds('modal')
    const button = buttonIn('modal')
    button.focus()
    const menu = defineSurface(Ask)
    void menu.open({ text: 'menu' }, { anchor: button })
    await shows('modal', 'menu')
    const seen = new Set([active(), ...await press(TAB, 7)])
    expect(seen.has(buttonIn('menu'))).toBe(true)
    expect(seen.has(before) || seen.has(after)).toBe(false)
    buttonIn('menu').focus()
    await userEvent.keyboard('{Escape}')
    await until(() => expect(menu.isOpen).toBe(false))
    await isOn(button)
    expect(ask.isOpen).toBe(true)
    await shows('modal')
    await holds('modal')
  })

  it('a surface that is leaving holds nothing', async () => {
    start(presentation)
    void ask.open()
    await shows('ask')
    await holds('ask')
    await rests()
    ask.close()
    await isOn(before)
    expect(texts()).toEqual(['ask'])
    after.focus()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(active()).toBe(after)
    await isEmpty()
    expect(active()).toBe(after)
  })

  it('a closed kept surface holds nothing, also after it was open', async () => {
    start(presentation, { page: () => h(SurfaceHost, { surface: ask, keepMounted: true }) })
    const isFree = async () => {
      before.focus()
      await userEvent.keyboard(TAB)
      expect(active()).toBe(after)
      await userEvent.keyboard(BACK)
      expect(active()).toBe(before)
    }
    await isFree()
    for (let round = 0; round < 2; round++) {
      void ask.open()
      await holds('ask')
      const seen = await press(TAB, 4)
      expect(seen.has(before) || seen.has(after)).toBe(false)
      ask.close()
      await isOn(before)
      await until(() => expect(buttonIn('ask').checkVisibility()).toBe(false))
      await isFree()
    }
  })

  it('after `replace` the focus returns to the first opener', async () => {
    start(presentation)
    void ask.open({ text: 'one' })
    await shows('one')
    await holds('one')
    for (const text of ['two', 'three']) {
      void ask.open({ text }, { mode: 'replace' })
      await shows(text)
      await holds(text)
    }
    ask.close()
    await isOn(before)
    await isEmpty()
    expect(active()).toBe(before)
  })

  it('a lower surface that closes does not take the focus from the upper one', async () => {
    start(presentation)
    void ask.open({ text: 'lower' })
    await shows('lower')
    await holds('lower')
    const upper = defineSurface(Ask)
    void upper.open({ text: 'upper' })
    await shows('lower', 'upper')
    await holds('upper')
    ask.close()
    await shows('upper')
    await holds('upper')
    const seen = await press(TAB, 4)
    expect(seen.has(before) || seen.has(after)).toBe(false)
    upper.close()
    await isOn(before)
    await isEmpty()
    expect(active()).toBe(before)
  })

  it('until slow content has loaded, the focus stays where it was, and then goes into the surface', async () => {
    let load: (component: Component) => void = () => {}
    const slow = defineSurface(defineAsyncComponent(() => new Promise<Component>((resolve) => { load = resolve })))
    start(presentation)
    void slow.open()
    await until(() => expect(slow.isLoading).toBe(true))
    expect(active()).toBe(before)
    load(Ask)
    await shows('ask')
    await holds('ask')
    slow.close()
    await isOn(before)
  })

  it('in a window that shows before its content, the focus is on the window itself', async () => {
    let load: (component: Component) => void = () => {}
    const slow = defineSurface(defineAsyncComponent(() => new Promise<Component>((resolve) => { load = resolve })), { whileLoading: 'show' })
    start(presentation)
    void slow.open()
    await until(() => expect(active()?.matches('dialog, [role=dialog]')).toBe(true))
    const seen = await press(TAB, 3)
    expect(seen.has(before) || seen.has(after)).toBe(false)
    load(Ask)
    await shows('ask')
    const later = await press(TAB, 4)
    expect(later.has(buttonIn('ask'))).toBe(true)
    slow.close()
    await isOn(before)
  })

  it('Escape closes three nested surfaces one by one, and the focus goes back step by step', async () => {
    start(presentation)
    const names = ['one', 'two', 'three']
    const surfaces = names.map(() => defineSurface(Ask))
    const openers: Element[] = [before]
    for (const [index, text] of names.entries()) {
      void surfaces[index]?.open({ text })
      await shows(...names.slice(0, index + 1))
      await holds(text)
      buttonIn(text).focus()
      openers.push(buttonIn(text))
    }
    await rests()
    for (const left of [2, 1, 0]) {
      await userEvent.keyboard('{Escape}')
      await shows(...names.slice(0, left))
      expect(surfaces.map(({ isOpen }) => isOpen)).toEqual(names.map((_, index) => index < left))
      await isOn(openers[left] as Element)
    }
  })
})

it('the native modal hears a `<form method="dialog">` in its content', async () => {
  const form = defineSurface(defineComponent({ setup: () => () => h('section', [h('form', { method: 'dialog' }, h('button', 'send'))]) }))
  start(Native)
  const result = form.open()
  await until(() => expect(root.querySelector('dialog')?.open).toBe(true))
  await rests()
  root.querySelector('button')?.click()
  expect(await result).toEqual({ status: 'dismissed', reason: 'user' })
  await isOn(before)
  await isEmpty()
})

it('`reka-ui` puts a menu at an anchor outside of the surfaces', async () => {
  after.style.cssText = 'position: fixed; left: 200px; top: 120px; width: 60px; height: 20px'
  start(Reka)
  void ask.open({ text: 'menu' }, { anchor: after })
  await shows('menu')
  await until(() => {
    const box = root.querySelector('[data-reka-popper-content-wrapper]')?.getBoundingClientRect()
    expect(box?.top).toBeGreaterThanOrEqual(140)
    expect(box?.top).toBeLessThan(160)
  })
  await holds('menu')
  after.remove()
  await isEmpty()
})
