import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { defineSurface, useSurfaceContext, useSurfaces } from '../../src/runtime'
import type { SurfaceContext } from '../../src/runtime'
import { app, Ask, isEmpty, rests, root, shows, start, texts, transition, until } from './setup'

/** The context of each presentation, in the order of opening. */
const contexts: SurfaceContext[] = []
const contextAt = (index: number): SurfaceContext => {
  const context = contexts[index]
  if (!context) throw new Error(`there is no surface ${index}`)
  return context
}

const Framed = defineComponent({
  setup(_, { slots }) {
    contexts.push(useSurfaceContext())
    return () => h('article', slots.default?.())
  }
})

const ask = defineSurface(Ask)

/** A focused button on the page, or inside `parent`. */
const focusedButton = (parent: Element = document.body) => {
  const button = document.createElement('button')
  parent.append(button)
  button.focus()
  return button
}

beforeEach(() => {
  contexts.length = 0
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
})

describe('open, isTop, isActive and level', () => {
  it('`open` is false from the start of the leave transition', async () => {
    start(Framed)
    void ask.open()
    await shows('ask')
    await rests()
    const { open } = contextAt(0)
    expect(open.value).toBe(true)
    const leaves = transition('leave', 'article')
    ask.close()
    await leaves
    expect(open.value).toBe(false)
    expect(texts()).toEqual(['ask'])
  })

  it('follow the stack', async () => {
    start(Framed)
    void ask.open({ text: 'lower' })
    void ask.open({ text: 'upper' })
    await shows('lower', 'upper')
    const [lower, upper] = [contextAt(0), contextAt(1)]
    expect([lower, upper].map(({ isTop, isActive, level }) => [isTop.value, isActive.value, level.value]))
      .toEqual([[false, false, 1], [true, true, 2]])
    app.runWithContext(useSurfaces).closeTop()
    expect([lower.isTop.value, lower.isActive.value]).toEqual([true, true])
  })

  it('a detached surface takes nothing from the one below it', async () => {
    start(Framed)
    void ask.open({ text: 'modal' })
    void ask.open({ text: 'banner' }, { mode: 'detached' })
    await shows('modal', 'banner')
    expect([contextAt(0).isTop.value, contextAt(0).isActive.value]).toEqual([true, true])
    expect([contextAt(1).isTop.value, contextAt(1).isActive.value]).toEqual([false, false])
  })

  it('leaves no attribute on the presentation', async () => {
    start(Framed)
    void ask.open()
    await shows('ask')
    await rests()
    expect(root.firstElementChild?.getAttributeNames().filter((name) => name !== 'class')).toEqual([])
  })
})

describe('opener', () => {
  it('is the element that had the focus, and the package never moves it', async () => {
    const button = focusedButton()
    start(Framed)
    void ask.open()
    await shows('ask')
    expect(contextAt(0).opener.value).toBe(button)
    expect(document.activeElement).toBe(button)
    ask.close()
    await isEmpty()
    expect(document.activeElement).toBe(button)
    button.remove()
  })

  it('is null when nothing had the focus, and when the element is gone', async () => {
    start(Framed)
    void ask.open({ text: 'none' })
    const button = focusedButton()
    void ask.open({ text: 'gone' })
    await shows('none', 'gone')
    expect(contextAt(0).opener.value).toBeNull()
    expect(contextAt(1).opener.value).toBe(button)
    button.remove()
    expect(contextAt(1).opener.value).toBeNull()
  })

  it('is an element of the surface below when that one stays open', async () => {
    start(Framed)
    void ask.open({ text: 'lower' })
    await shows('lower')
    const inside = root.querySelector('button')
    inside?.focus()
    void ask.open({ text: 'upper' })
    await shows('lower', 'upper')
    expect(contextAt(1).opener.value).toBe(inside)
  })

  it('is the one of the surface below when that one closes first', async () => {
    const button = focusedButton()
    start(Framed)
    const lower = ask.open({ text: 'lower' })
    await shows('lower')
    await rests()
    root.querySelector('button')?.focus()
    void defineSurface(Ask).open({ text: 'upper' })
    await shows('lower', 'upper')
    ask.close()
    await lower
    expect(contextAt(1).opener.value).toBe(button)
    await shows('upper')
    expect(contextAt(1).opener.value).toBe(button)
    button.remove()
    expect(contextAt(1).opener.value).toBeNull()
  })

  it('is the one of the surface that this one replaced, also after several of them', async () => {
    const button = focusedButton()
    start(Framed)
    void ask.open({ text: 'first' })
    await shows('first')
    for (const text of ['second', 'third']) {
      root.querySelector<HTMLElement>('article:last-child button')?.focus()
      void ask.open({ text }, { mode: 'replace' })
      await shows(text)
    }
    expect(contexts.map(({ opener }) => opener.value)).toEqual([button, button, button])
    button.remove()
  })

  it('is the focused element when that was outside the surface that this one replaced', async () => {
    start(Framed)
    void ask.open({ text: 'first menu' })
    await shows('first menu')
    const next = focusedButton()
    void ask.open({ text: 'second menu' }, { mode: 'replace' })
    await shows('second menu')
    expect(contextAt(1).opener.value).toBe(next)
    next.remove()
  })

  it('is the one of a surface that is still leaving', async () => {
    const button = focusedButton()
    start(Framed)
    const answered = ask.open({ text: 'step one' })
    await shows('step one')
    await rests()
    root.querySelector('button')?.focus()
    root.querySelector('button')?.click()
    await answered
    void ask.open({ text: 'step two' })
    await until(() => expect(contexts).toHaveLength(2))
    expect(contextAt(1).opener.value).toBe(button)
    button.remove()
  })
})

describe('useSurfaceContext()', () => {
  const Deep = defineComponent({
    setup() {
      const { resolve, dismiss } = useSurfaceContext<number>()
      return () => h('p', [h('button', { class: 'yes', onClick: () => resolve(7) }), h('button', { class: 'no', onClick: dismiss })])
    }
  })
  const Around = defineComponent({ setup: () => () => h('section', [h('b', 'deep'), h('div', h(Deep))]) })

  it.each([
    ['.yes', { status: 'resolved', value: 7 }],
    ['.no', { status: 'dismissed', reason: 'user' }]
  ])('a deep child answers with `%s`', async (selector, expected) => {
    start()
    const result = defineSurface(Around).open()
    await shows('deep')
    root.querySelector<HTMLElement>(selector)?.click()
    expect(await result).toEqual(expected)
  })

  it('throws outside of a surface', () => {
    start()
    expect(() => app.runWithContext(() => useSurfaceContext())).toThrow('inside a surface')
  })
})
