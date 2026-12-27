import { defineAsyncComponent, defineComponent, h, ref } from 'vue'
import type { Component } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { defineSurface, SurfaceHost, useSurfaces } from '../../src/runtime'
import { app, click, isEmpty, Modal, root, shows, start, until } from './setup'

/** What Vite calls when somebody saves a file: a new template, or a new component when the script has changed. */
interface HotReload {
  createRecord: (id: string, component: Component) => boolean
  rerender: (id: string, render: () => unknown) => void
  reload: (id: string, component: Component) => void
}
const { createRecord, reload } = (globalThis as unknown as { __VUE_HMR_RUNTIME__: HotReload }).__VUE_HMR_RUNTIME__

let files = 0
/** A component from a file. `edit` saves the file with another one. */
const inFile = (component: Component) => {
  const id = `file${++files}`
  Object.assign(component, { __hmrId: id })
  createRecord(id, component)
  return { component, edit: (next: Component) => reload(id, Object.assign(next, { __hmrId: id })) }
}

const form = (text: string) => defineComponent({
  emits: { resolve: (_text: string) => true },
  setup: (_, { emit }) => () => h('section', [h('b', text), h('input'), h('button', { onClick: () => emit('resolve', text) })])
})
const broken = () => defineComponent({
  setup() {
    throw new Error('broken by the edit')
  }
})
const frame = (text: string) => defineComponent({ setup: (_, { slots }) => () => h('article', [h('i', text), slots.default?.()]) })

const stack = () => app.runWithContext(useSurfaces).stack.value

describe.each<[string, Component | undefined]>([['without a presentation', undefined], ['in a presentation', Modal]])('%s, an edit of an open surface', (_name, presentation) => {
  it('shows the new component, which can still answer', async () => {
    const { component, edit } = inFile(form('old'))
    start(presentation)
    const result = defineSurface(component).open()
    await shows('old')
    edit(form('new'))
    await shows('new')
    expect(stack()).toHaveLength(1)
    click('section button')
    expect(await result).toEqual({ status: 'resolved', value: 'new' })
    await isEmpty()
  })

  it('does the same for a lazy one', async () => {
    const { component, edit } = inFile(form('old'))
    start(presentation)
    const result = defineSurface(defineAsyncComponent(() => Promise.resolve(component))).open()
    await shows('old')
    edit(form('new'))
    await shows('new')
    click('section button')
    expect(await result).toEqual({ status: 'resolved', value: 'new' })
    await isEmpty()
  })

  it('that breaks it settles the promise, and the next open() tries again', async () => {
    const { component, edit } = inFile(form('old'))
    start(presentation)
    const surface = defineSurface(component)
    const result = surface.open()
    await shows('old')
    edit(broken())
    expect(await result).toMatchObject({ status: 'dismissed', reason: 'error', error: { message: 'broken by the edit' } })
    expect(stack()).toEqual([])
    await isEmpty()
    edit(form('mended'))
    void surface.open()
    await shows('mended')
  })

  it('of a kept one that is closed leaves it hidden', async () => {
    const { component, edit } = inFile(form('old'))
    const surface = defineSurface(component)
    start(presentation, { page: () => h(SurfaceHost, { surface, keepMounted: true }) })
    edit(form('new'))
    await shows('new')
    const box = root.querySelector<HTMLElement>('main > *')
    expect(box?.style.display).toBe('none')
    void surface.open()
    await until(() => expect(root.querySelector<HTMLElement>('main > *')?.style.display).toBe(''))
  })
})

describe('an edit of the presentation', () => {
  it('leaves the surface open, and its element is known', async () => {
    const { component, edit } = inFile(frame('old'))
    start(component)
    const result = defineSurface(form('outer')).open()
    await shows('outer')
    edit(frame('new'))
    await until(() => expect(root.querySelector('article i')?.textContent).toBe('new'))
    void defineSurface(form('inner'), { anchor: () => root.querySelector('article i') }).open()
    await shows('outer', 'inner')
    expect(root.querySelector('article')?.textContent).toContain('inner')
    click('section button')
    expect(await result).toEqual({ status: 'resolved', value: 'outer' })
  })

  it('that breaks it settles the promise', async () => {
    const { component, edit } = inFile(frame('old'))
    start(component)
    const result = defineSurface(form('text')).open()
    await shows('text')
    edit(broken())
    expect(await result).toMatchObject({ status: 'dismissed', reason: 'error' })
    expect(stack()).toEqual([])
    await until(() => expect(root.querySelector('section')).toBeNull())
  })
})

it('an edit of the page with the `<SurfaceHost>` closes its surface, and the promise settles', async () => {
  const surface = defineSurface(form('text'))
  const page = () => defineComponent({
    setup() {
      const open = ref(false)
      return () => h(SurfaceHost, { surface, open: open.value, 'onUpdate:open': (value: boolean) => { open.value = value } })
    }
  })
  const { component, edit } = inFile(page())
  start(undefined, { page: () => h(component) })
  const result = surface.open()
  await shows('text')
  edit(page())
  expect(await result).toEqual({ status: 'dismissed', reason: 'unmounted' })
  await until(() => expect(root.querySelector('section')).toBeNull())
})
