import { computed, defineComponent, h, KeepAlive, ref } from 'vue'
import type { VNodeChild } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { defineSurface, SurfaceHost, setLeaving, useSurfaceContext, useSurfaces } from '../../src/index'
import type { SurfaceContext, SurfaceResult } from '../../src/index'
import { app, click, rests, root, start, texts, transition, until } from './setup'

let context: SurfaceContext | undefined

const Product = defineComponent({
  props: { id: { type: String, default: 'none' } },
  emits: { resolve: (_id: string) => true, dismiss: () => true },
  setup(props, { emit }) {
    context = useSurfaceContext()
    return () => h('section', [
      h('b', props.id), h('input'),
      h('button', { class: 'buy', onClick: () => emit('resolve', props.id) }),
      h('button', { class: 'x', onClick: () => emit('dismiss') })
    ])
  }
})

const product = defineSurface(Product)
const isOpen = ref(false)
/** What the host wrote to the model, and what it said about results. */
const writes = vi.fn((value: boolean) => { isOpen.value = value })
const results = vi.fn<(result: SurfaceResult) => void>()

const host = (more: object = {}) => h(SurfaceHost, {
  surface: product, open: isOpen.value, 'onUpdate:open': writes, onResult: results, ...more
})
const begin = (page: () => VNodeChild = host) => start(undefined, { page })
const shows = (...expected: string[]) => until(() => expect(texts()).toEqual(expected))
const settles = () => new Promise((resolve) => setTimeout(resolve, 20))

beforeEach(() => {
  isOpen.value = false
  writes.mockClear()
  results.mockClear()
})

describe('the model', () => {
  it('opens the surface from the first render on, and closes it with the reason `close`', async () => {
    isOpen.value = true
    begin()
    expect(texts()).toEqual(['none'])
    expect(app.runWithContext(useSurfaces).stack.value).toHaveLength(1)
    expect(product.isOpen).toBe(true)
    isOpen.value = false
    await shows()
    expect(results.mock.calls).toEqual([[{ status: 'dismissed', reason: 'close' }]])
    expect(writes).not.toHaveBeenCalled()
  })

  it('opens and closes it again and again', async () => {
    begin()
    for (let round = 0; round < 2; round++) {
      isOpen.value = true
      await shows('none')
      isOpen.value = false
      await shows()
    }
    expect(results).toHaveBeenCalledTimes(2)
    expect(writes).not.toHaveBeenCalled()
  })

  it('turns false when the surface closes itself, after the event `result`', async () => {
    isOpen.value = true
    begin(() => host({ props: { id: '7' } }))
    click('.buy')
    expect(results.mock.calls).toEqual([[{ status: 'resolved', value: '7' }]])
    await until(() => expect(writes.mock.calls).toEqual([[false]]))
    await shows()
    await settles()
    expect(results).toHaveBeenCalledOnce()
    expect(writes).toHaveBeenCalledOnce()
  })

  it('turns false when something else closes the surface', async () => {
    isOpen.value = true
    begin()
    app.runWithContext(useSurfaces).closeAll()
    await until(() => expect(writes.mock.calls).toEqual([[false]]))
  })

  it('is not written when the page has changed it already', async () => {
    isOpen.value = true
    begin()
    click('.x')
    isOpen.value = false
    await settles()
    expect(writes).not.toHaveBeenCalled()
    expect(results.mock.calls).toEqual([[{ status: 'dismissed', reason: 'user' }]])
  })

  it('can stay as it is: the surface closes all the same, and opens at the next change', async () => {
    writes.mockImplementationOnce(() => {})
    isOpen.value = true
    begin()
    click('.x')
    await shows()
    expect(isOpen.value).toBe(true)
    isOpen.value = false
    await settles()
    isOpen.value = true
    await shows('none')
  })
})

describe('open() of the surface', () => {
  it('turns the model true and opens it once', async () => {
    begin()
    void product.open({ id: '1' })
    await shows('1')
    await until(() => expect(writes.mock.calls).toEqual([[true]]))
    await settles()
    expect(app.runWithContext(useSurfaces).stack.value).toHaveLength(1)
  })

  it('works before the host is there', async () => {
    const isPage = ref(false)
    start(undefined, { mount: false, page: () => isPage.value ? host() : null })
    void product.open({ id: 'early' })
    isPage.value = true
    await shows('early')
    await until(() => expect(writes.mock.calls).toEqual([[true]]))
  })

  it('replaces the open one, and the model stays true', async () => {
    isOpen.value = true
    begin()
    void product.open({ id: '2' })
    expect(results.mock.calls).toEqual([[{ status: 'dismissed', reason: 'replaced' }]])
    await shows('2')
    await settles()
    expect(writes).not.toHaveBeenCalled()
  })
})

it('with `once`, the model still opens the surface of its own place', async () => {
  const once = defineSurface(Product, { once: true })
  begin(() => isOpen.value ? h(SurfaceHost, { surface: once, open: true, props: { id: 'host' } }) : null)
  void once.open({ id: 'before' })
  await shows('before')
  isOpen.value = true
  await shows('host', 'before')
  void once.open({ id: 'after' })
  await settles()
  expect(texts()).toEqual(['host', 'before'])
})

describe('the props of the host', () => {
  /** As with a query: the id and the state are one thing, and both go at once. */
  const byQuery = (more: object = {}) => {
    const query = ref<string | undefined>('1')
    const open = computed({ get: () => Boolean(query.value), set: (value) => { if (!value) query.value = undefined } })
    begin(() => host({ open: open.value, 'onUpdate:open': (value: boolean) => { open.value = value }, props: { id: query.value }, ...more }))
    return query
  }

  it.each([['', {}], [' and is kept', { keepMounted: true }]])('reach the surface that is open%s, and it stays the same', async (_name, more) => {
    const query = byQuery(more)
    await shows('1')
    const element = root.querySelector('section')
    query.value = '2'
    await shows('2')
    expect(root.querySelector('section')).toBe(element)
    expect(results).not.toHaveBeenCalled()
  })

  it('are in the stack as they were when it opened, under those of open()', async () => {
    const query = byQuery()
    const { stack } = app.runWithContext(useSurfaces)
    const opened = () => stack.value.map(({ content }) => content.props)
    expect(opened()).toEqual([{ id: '1' }])
    query.value = '2'
    await shows('2')
    expect(opened()).toEqual([{ id: '1' }])
    void product.open({ id: '3' })
    expect(opened()).toEqual([{ id: '3' }])
    void product.open()
    expect(opened()).toEqual([{ id: '2' }])
    query.value = '4'
    await shows('4')
  })

  it.each([['', {}], [' of a kept one', { keepMounted: true }]])('the last ones stay until the leave transition%s has ended', async (_name, more) => {
    const query = byQuery(more)
    await until(() => expect(texts()).toEqual(['1']))
    await rests()
    for (const close of [() => { query.value = undefined }, () => click('.x')]) {
      query.value = '1'
      await until(() => expect(product.isOpen).toBe(true))
      await rests()
      const leaves = transition('leave', 'section')
      close()
      await leaves
      expect(query.value).toBeUndefined()
      expect(texts()).toEqual(['1'])
      await until(() => expect(texts()).not.toContain('1'))
    }
  })
})

it('hears of a closed surface only when the next page is there', async () => {
  const leave = (isLeaving: boolean) => app.runWithContext(() => setLeaving(isLeaving))
  isOpen.value = true
  begin()
  leave(true)
  click('.x')
  await shows()
  await settles()
  expect(results).toHaveBeenCalledOnce()
  expect(writes).not.toHaveBeenCalled()
  leave(false)
  await until(() => expect(writes.mock.calls).toEqual([[false]]))
})

describe('when the host goes', () => {
  it('says so in the event `result`, and never writes to the model', async () => {
    const isPage = ref(true)
    isOpen.value = true
    begin(() => isPage.value ? host() : null)
    isPage.value = false
    await shows()
    await settles()
    expect(results.mock.calls).toEqual([[{ status: 'dismissed', reason: 'unmounted' }]])
    expect(writes).not.toHaveBeenCalled()
  })

  it('does not write either when the surface closed just before that', async () => {
    const isPage = ref(true)
    isOpen.value = true
    begin(() => isPage.value ? host() : null)
    click('.buy')
    isPage.value = false
    await settles()
    expect(results.mock.calls).toEqual([[{ status: 'resolved', value: 'none' }]])
    expect(writes).not.toHaveBeenCalled()
  })

  it('opens the surface again when `<KeepAlive>` brings the page back', async () => {
    const isPage = ref(true)
    isOpen.value = true
    const Page = defineComponent({ name: 'Page', setup: () => () => h('div', host()) })
    const Other = defineComponent({ name: 'Other', setup: () => () => h('p') })
    begin(() => h(KeepAlive, null, () => h(isPage.value ? Page : Other)))
    await shows('none')
    isPage.value = false
    await until(() => expect(product.isOpen).toBe(false))
    await settles()
    expect(writes).not.toHaveBeenCalled()
    isPage.value = true
    await until(() => expect(product.isOpen).toBe(true))
    await until(() => expect(root.querySelector('main section')).not.toBeNull())
  })
})

it('keeps its own surface when a later host names the same one', async () => {
  begin(() => [h('div', { id: 'a' }, h(SurfaceHost, { surface: product })), h('div', { id: 'b' }, host({ props: { id: 'b' } })), h('div', { id: 'c' }, h(SurfaceHost, { surface: product, props: { id: 'c' } }))])
  isOpen.value = true
  await until(() => expect(root.querySelector('#b section')).not.toBeNull())
  expect(root.querySelectorAll('section')).toHaveLength(1)
  expect(app.runWithContext(useSurfaces).stack.value.map(({ content }) => content.props)).toEqual([{ id: 'b' }])
})

it('finds the anchor of its surface, which comes into the page together with the host', async () => {
  const anchored = defineSurface(Product, { anchor: () => document.querySelector('#link') })
  isOpen.value = true
  begin(() => [h(SurfaceHost, { surface: anchored, open: isOpen.value }), h('a', { id: 'link' })])
  await shows('none')
  expect(context?.anchor.value).toBe(document.querySelector('#link'))
})

it('without a model only says the result', async () => {
  begin(() => h(SurfaceHost, ({
	surface: product,
	onResult: results,
	'onUpdate:open': writes
})))
  void product.open()
  await shows('none')
  click('.x')
  await shows()
  expect(results.mock.calls).toEqual([[{ status: 'dismissed', reason: 'user' }]])
  expect(writes).not.toHaveBeenCalled()
})
