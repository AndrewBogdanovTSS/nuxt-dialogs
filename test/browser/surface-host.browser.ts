import { computed, createApp, defineAsyncComponent, defineComponent, h, inject, KeepAlive, provide, ref, shallowRef } from 'vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHoverboard, defineSurface, SurfaceHost, useSurfaceContext, useSurfaces } from '../../src/index'
import { app, Ask, click, isEmpty, Modal, root, shows, start, startWith, texts, until } from './setup'

const ask = defineSurface(Ask)

/** The texts of the surfaces in the page, and of those in the automatic host. */
const places = () => {
  const inPage = [...root.querySelectorAll('main section')].map((section) => section.firstElementChild?.textContent)
  return { page: inPage, automatic: texts().filter((text) => !inPage.includes(text)) }
}

describe('without a slot', () => {
  it('renders its surface at its place, where the surface sees what the parent provides', async () => {
    const Reader = defineComponent({ setup: () => () => h('section', [h('b', inject('page', 'nothing'))]) })
    const reader = defineSurface(Reader)
    const Page = defineComponent({
      setup() {
        provide('page', 'from the page')
        return () => h('div', [h(SurfaceHost, { surface: reader })])
      }
    })
    start(undefined, { page: () => h(Page) })
    expect(root.querySelector('main div')?.childElementCount).toBe(0)
    void reader.open()
    await shows('from the page')
    expect(root.querySelector('main div > section')).not.toBeNull()
    expect(root.querySelectorAll('section')).toHaveLength(1)
  })

  it('gives the result and the context like any host', async () => {
    const levels: number[] = []
    const Seven = defineComponent({
      setup() {
        const { level, resolve } = useSurfaceContext<number>()
        levels.push(level.value)
        return () => h('section', [h('button', { onClick: () => resolve(7) }, 'seven')])
      }
    })
    const seven = defineSurface(Seven)
    start(undefined, { page: () => h(SurfaceHost, { surface: seven }) })
    const result = seven.open()
    await shows('seven')
    click('main button')
    expect(await result).toEqual({ status: 'resolved', value: 7 })
    expect(levels).toEqual([1])
    await until(() => expect(root.querySelector('section')).toBeNull())
  })
})

it('gives the surface the props of the host, and those of open() win', async () => {
  const Pair = defineComponent({ props: { a: String, b: String }, setup: (props) => () => h('section', [h('b', `${props.a} ${props.b}`)]) })
  const pair = defineSurface(Pair)
  const b = ref('host')
  start(undefined, { page: () => h(SurfaceHost, { surface: pair, props: { a: 'host', b: b.value } }) })
  void pair.open({ a: 'open' })
  await shows('open host')
  b.value = 'later'
  await shows('open later')
})

it('gives the surface its events and its `v-model` through the props, and not from the host itself', async () => {
  const Review = defineComponent({
    props: { modelValue: { type: String, required: true } },
    emits: { 'update:modelValue': (_text: string) => true, flagged: (_reason: string) => true },
    setup: (props, { emit }) => () => h('section', [
      h('b', props.modelValue),
      h('i', { onClick: () => { emit('update:modelValue', 'changed'); emit('flagged', 'spam') } })
    ])
  })
  const review = defineSurface(Review)
  const text = ref('typed')
  const [onFlagged, onHost] = [vi.fn(), vi.fn()]
  const onText = (value: string) => { text.value = value }
  start(undefined, {
    page: () => h(SurfaceHost, {
      surface: review, open: true, onFlagged: onHost, props: { modelValue: text.value, 'onUpdate:modelValue': onText, onFlagged }
    })
  })
  await shows('typed')
  root.querySelector('i')?.click()
  await shows('changed')
  expect(onFlagged.mock.calls).toEqual([['spam']])
  expect(onHost).not.toHaveBeenCalled()
})

it('reads a getter in the options each time the surface opens', async () => {
  let presentation: 'modal' | false = 'modal'
  const card = defineSurface(Ask, {
    get presentation() {
      return presentation
    }
  })
  const isOpen = ref(true)
  startWith({ presentations: { modal: Modal } }, { page: () => h(SurfaceHost, { surface: card, open: isOpen.value }) })
  await until(() => expect(root.querySelector('main article section')).not.toBeNull())
  isOpen.value = false
  await until(() => expect(root.querySelector('main section')).toBeNull())
  presentation = false
  isOpen.value = true
  await until(() => expect(root.querySelector('main section')).not.toBeNull())
  expect(root.querySelector('main article')).toBeNull()
})

it('gives a component in its slot a real context, as a story or a test needs it', async () => {
  const Button = defineComponent({
    setup() {
      const { resolve, presentation } = useSurfaceContext()
      return () => h('button', { class: 'order', onClick: () => resolve(4711) }, String(presentation.value))
    }
  })
  const frame = defineSurface(defineComponent({ setup: (_, { slots }) => () => h('div', slots.default?.()) }), { presentation: 'modal' })
  const onResult = vi.fn()
  startWith({ presentations: { modal: Modal } }, { page: () => h(SurfaceHost, { surface: frame, open: true, onResult }, () => h(Button)) })
  await until(() => expect(root.querySelector('article .order')?.textContent).toBe('modal'))
  root.querySelector<HTMLElement>('.order')?.click()
  expect(onResult.mock.calls).toEqual([[{ status: 'resolved', value: 4711 }]])
})

it('a test answers for the user through the stack, before the content is there', async () => {
  start()
  const Filters = defineComponent({ emits: { resolve: (_sizes: string[]) => true } })
  const Never = defineAsyncComponent(() => new Promise<typeof Filters>(() => {}))
  const Page = defineComponent({
    setup() {
      const sizes = ref<string[]>([])
      const choose = async () => {
        const selection = await defineSurface(Never).open()
        if (selection.status === 'resolved') sizes.value = selection.value
      }
      return () => h('button', { onClick: choose }, `Filters (${sizes.value.length})`)
    }
  })
  // As in `docs/testing.md`
  const page = document.createElement('div')
  const own = createApp(Page).use(createHoverboard())
  own.mount(page)
  const button = page.querySelector('button')
  button?.click()
  useSurfaces().stack.value.at(-1)?.resolve(['S', 'M'])
  await expect.poll(() => button?.textContent).toBe('Filters (2)')
  own.unmount()
})

describe('with slots', () => {
  const Card = defineComponent({ setup: (_, { slots }) => () => h('section', [h('b', slots.default?.()), h('i', slots.footer?.())]) })

  it('gives them to the surface, and they share the state of the page', async () => {
    const card = defineSurface(Card)
    const typed = ref('one')
    start(undefined, {
      page: () => [h('u', typed.value), h(SurfaceHost, { surface: card }, {
        default: () => h('input', { value: typed.value, onInput: (event: Event) => { typed.value = (event.target as HTMLInputElement).value } }),
        footer: () => `typed: ${typed.value}`
      })]
    })
    void card.open()
    await until(() => expect(root.querySelector('main i')?.textContent).toBe('typed: one'))
    const input = root.querySelector('input')
    if (!input) throw new Error('no input')
    input.value = 'two'
    input.dispatchEvent(new Event('input'))
    await until(() => expect(root.querySelector('main i')?.textContent).toBe('typed: two'))
    expect(root.querySelector('u')?.textContent).toBe('two')
    expect(root.querySelector('input')).toBe(input)
  })
})

describe('two kinds of hosts, one stack', () => {
  it('a surface without a host of its own renders in the automatic one', async () => {
    const other = defineSurface(Ask)
    start(undefined, { page: () => h(SurfaceHost, { surface: ask }) })
    void other.open({ text: 'other' })
    void ask.open({ text: 'mine' })
    void app.runWithContext(useSurfaces).open(Ask, { text: 'loose' })
    await until(() => expect(places()).toEqual({ page: ['mine'], automatic: ['other', 'loose'] }))
    const { stack, closeTop } = app.runWithContext(useSurfaces)
    expect(stack.value.map(({ level }) => level)).toEqual([1, 2, 3])
    closeTop()
    closeTop()
    await shows('other')
  })

  it('a surface that opens while the page is set up renders at its place', async () => {
    const Page = defineComponent({
      setup() {
        void ask.open({ text: 'early' })
        return () => h(SurfaceHost, { surface: ask })
      }
    })
    const isPage = ref(false)
    start(undefined, { page: () => isPage.value ? h(Page) : null })
    isPage.value = true
    await until(() => expect(places()).toEqual({ page: ['early'], automatic: [] }))
  })

  it('a surface that is open already stays where it is', async () => {
    const isPage = ref(false)
    start(undefined, { page: () => isPage.value ? h(SurfaceHost, { surface: ask }) : null })
    void ask.open({ text: 'first' })
    await shows('first')
    const element = root.querySelector('section')
    isPage.value = true
    void ask.open({ text: 'second' })
    await until(() => expect(places()).toEqual({ page: ['second'], automatic: ['first'] }))
    expect([...root.querySelectorAll('section')]).toContain(element)
  })

  it('of two hosts for one surface, the one that came last takes it', async () => {
    const isSecond = ref(true)
    start(undefined, {
      page: () => [h('div', { id: 'a' }, h(SurfaceHost, { surface: ask })), isSecond.value ? h('div', { id: 'b' }, h(SurfaceHost, { surface: ask })) : null]
    })
    void ask.open({ text: 'one' })
    await until(() => expect(root.querySelector('#b section')).not.toBeNull())
    isSecond.value = false
    await until(() => expect(ask.isOpen).toBe(false))
    void ask.open({ text: 'two' })
    await until(() => expect(root.querySelector('#a section')).not.toBeNull())
    expect(root.querySelectorAll('section')).toHaveLength(1)
  })
})

describe('when it goes away', () => {
  it('dismisses its surface with the reason `unmounted`, and no other', async () => {
    const isPage = ref(true)
    start(undefined, { page: () => isPage.value ? h(SurfaceHost, { surface: ask }) : null })
    const mine = ask.open({ text: 'mine' })
    void app.runWithContext(useSurfaces).open(Ask, { text: 'other' })
    await shows('mine', 'other')
    isPage.value = false
    expect(await mine).toEqual({ status: 'dismissed', reason: 'unmounted' })
    await shows('other')
    void ask.open({ text: 'again' })
    await until(() => expect(places()).toEqual({ page: [], automatic: ['other', 'again'] }))
  })

  it('does the same when `<KeepAlive>` puts its page aside', async () => {
    const isPage = ref(true)
    const Page = defineComponent({ name: 'Page', setup: () => () => h('div', h(SurfaceHost, { surface: ask })) })
    const Other = defineComponent({ name: 'Other', setup: () => () => h('p') })
    start(undefined, { page: () => h(KeepAlive, null, () => h(isPage.value ? Page : Other)) })
    const first = ask.open({ text: 'first' })
    await until(() => expect(places()).toEqual({ page: ['first'], automatic: [] }))
    isPage.value = false
    expect(await first).toEqual({ status: 'dismissed', reason: 'unmounted' })
    void ask.open({ text: 'elsewhere' })
    await until(() => expect(places()).toEqual({ page: [], automatic: ['elsewhere'] }))
    ask.close()
    isPage.value = true
    await until(() => expect(root.querySelector('main div')).not.toBeNull())
    void ask.open({ text: 'back' })
    await until(() => expect(places()).toEqual({ page: ['back'], automatic: [] }))
  })
})

it('knows its surface when a `ref` holds it', async () => {
  const current = ref(ask)
  start(undefined, { page: () => h(SurfaceHost, { surface: current.value }) })
  void ask.open({ text: 'mine' })
  await until(() => expect(places()).toEqual({ page: ['mine'], automatic: [] }))
  expect(current.value.isOpen).toBe(true)
})

it('follows a change of its surface', async () => {
  const other = defineSurface(Ask)
  const current = shallowRef(ask)
  const isOpen = computed(() => [ask.isOpen, other.isOpen])
  start(undefined, { page: () => h(SurfaceHost, { surface: current.value }) })
  void ask.open({ text: 'old' })
  await until(() => expect(places().page).toEqual(['old']))
  current.value = other
  await until(() => expect(root.querySelector('main')).not.toBeNull())
  void other.open({ text: 'new' })
  await until(() => expect(places().page).toEqual(['old', 'new']))
  expect(isOpen.value).toEqual([true, true])
})

it('leaves nothing in the page after its surface has closed', async () => {
  start()
  void ask.open()
  await shows('ask')
  ask.close()
  await isEmpty()
})
