import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { computed, createSSRApp, defineAsyncComponent, defineComponent, h } from 'vue'
import type { VNodeChild } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createHoverboard, defineSurface, SurfaceHost, useSurfaceContext, useSurfaces } from '../src/index'
import type { HoverboardOptions } from '../src/index'

declare module '../src/core/types' {
  interface SurfacePresentations { modal: true, panel: true }
  interface SurfaceBreakpoints { md: true, lg: true }
}

const Links = defineComponent({
  props: { items: { type: Array as () => string[], default: () => [] } },
  setup: (props) => () => h('nav', props.items.map((href) => h('a', { href })))
})
const Frame = defineComponent({
  setup(_, { slots }) {
    const { isTop, level, open } = useSurfaceContext()
    return () => h('article', { 'data-context': [open.value, isTop.value, level.value].join() }, slots.default?.())
  }
})
const Broken = defineComponent({
  setup() {
    throw new Error('broken')
  }
})

const links = defineSurface(Links)
const other = defineSurface(Links)
const items = ['/shoes']

/** The HTML of a page, without the comments that Vue leaves for the hydration. */
const render = async (page: () => VNodeChild, options: HoverboardOptions = {}) => {
  const app = createSSRApp({ render: page }).use(createHoverboard({ ssr: true, ...options }))
  const warnings: string[] = []
  app.config.warnHandler = (warning) => warnings.push(warning)
  const html = await renderToString(app)
  return { html: html.replace(/<!--.*?-->/g, ''), warnings }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the HTML of the server', () => {
  it('has the links of a closed kept surface, hidden', async () => {
    const { html, warnings } = await render(() => h(SurfaceHost, { surface: links, props: { items }, keepMounted: true }))
    expect(html).toBe('<nav style="display:none;"><a href="/shoes"></a></nav>')
    expect(warnings).toEqual([])
  })

  it('has the props that the host gives the window of a closed kept surface', async () => {
    const menu = defineSurface(Links, { presentationProps: { title: 'defined', lang: 'en' } })
    const { html } = await render(
      () => h(SurfaceHost, { surface: menu, presentationProps: { lang: 'fr' }, keepMounted: true }), { presentations: { adaptive: Frame } }
    )
    expect(html).toBe('<article data-context="false,false,0" title="defined" lang="fr" style="display:none;"><nav></nav></article>')
  })

  it('has nothing of a closed surface that is not kept', async () => {
    const { html } = await render(() => h(SurfaceHost, { surface: links, props: { items }, open: false }))
    expect(html).toBe('')
  })

  it.each([['', {}], [' and is kept', { keepMounted: true }]])('has a surface that its model holds open%s, as the browser will show it', async (_name, more) => {
    const { html, warnings } = await render(
      () => h(SurfaceHost, { surface: links, props: { items }, open: true, ...more }), { presentations: { adaptive: Frame } }
    )
    expect(html).toBe('<article data-context="true,true,1"><nav><a href="/shoes"></a></nav></article>')
    expect(warnings).toEqual([])
  })

  it('has the content of a lazy surface', async () => {
    const lazy = defineSurface(defineAsyncComponent(async () => Links))
    const { html } = await render(() => h(SurfaceHost, { surface: lazy, props: { items }, open: true }))
    expect(html).toBe('<nav><a href="/shoes"></a></nav>')
  })

  it('has no surface whose presentation depends on the width, and says so', async () => {
    const byWidth = defineSurface(Links, { presentation: { base: 'panel', lg: 'modal' } })
    const names = { presentations: { panel: Frame, modal: Frame }, breakpoints: { lg: 1024 } }
    for (const more of [{ open: true }, { keepMounted: true }]) {
      const { html, warnings } = await render(() => h(SurfaceHost, { surface: byWidth, ...more }), names)
      expect(html).toBe('')
      expect(warnings).toEqual([expect.stringContaining('names by breakpoint')])
    }
    const { warnings } = await render(() => h(SurfaceHost, { surface: byWidth, open: false }), names)
    expect(warnings).toEqual([])
  })

  it('has no surface that stands at an element', async () => {
    const anchored = defineSurface(Links, { anchor: () => document.querySelector('a') })
    const { html } = await render(() => h(SurfaceHost, { surface: anchored, open: true }))
    expect(html).toBe('')
  })

  it('has the page without a surface that fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { html } = await render(
      () => [h('h1'), h(SurfaceHost, { surface: defineSurface(Broken), open: true })], { presentations: { adaptive: Frame } }
    )
    expect(html).toContain('<h1></h1>')
    expect(log).toHaveBeenCalledWith(new Error('broken'))
  })
})

it('an error of a closed kept surface goes to the app', async () => {
  await expect(render(() => h(SurfaceHost, { surface: defineSurface(Broken), keepMounted: true }))).rejects.toThrow('broken')
})

describe('on the server', () => {
  it('open() settles with the reason `ssr`, also when the surface has a host, and no listener hears of anything', async () => {
    const seen = vi.fn()
    const results: unknown[] = []
    const Page = defineComponent({
      setup() {
        const { open } = useSurfaces()
        return () => [
          h(SurfaceHost, { surface: links, props: { items }, open: true }),
          h(defineComponent({
            async setup() {
              results.push(await links.open(), await open(Links))
              return () => null
            }
          }))
        ]
      }
    })
    const { html } = await render(() => h(Page), { onOpen: seen, onClose: seen })
    expect(html).toBe('<nav><a href="/shoes"></a></nav>')
    expect(results).toEqual([{ status: 'dismissed', reason: 'ssr' }, { status: 'dismissed', reason: 'ssr' }])
    expect(seen).not.toHaveBeenCalled()
  })

  it('requests that run at the same time share nothing', async () => {
    const page = (id: string) => () => [
      h(SurfaceHost, { surface: links, props: { items: [id] }, open: true }),
      h(defineComponent({
        async setup() {
          const { stack } = useSurfaces()
          await new Promise((resolve) => setTimeout(resolve, 10))
          return () => h('i', JSON.stringify(stack.value.map(({ content, level }) => [content.props, level])))
        }
      }))
    ]
    const pages = await Promise.all(['a', 'b'].map((id) => render(page(id))))
    for (const [n, id] of ['a', 'b'].entries()) {
      expect(pages[n]?.html).toBe(`<nav><a href="${id}"></a></nav><i>[[{&quot;items&quot;:[&quot;${id}&quot;]},1]]</i>`)
    }
  })

  // A server runs for days, so whatever a request leaves behind adds up, and its props can be about a visitor
  it.each<[string, () => unknown]>([
    ['`isLoading` of the surface', () => links.isLoading],
    // Asks for each surface above whether the user can see it
    ['`isActive` of a surface below another one', () => useSurfaces().stack.value[0]?.isActive]
  ])('keeps nothing of a request that has read %s in a `computed`', async (_name, read) => {
    const Reader = defineComponent({
      setup() {
        const value = computed(read)
        return () => h('i', String(value.value))
      }
    })
    const request = async () => {
      const own = ['/shoes']
      const page = () => [
        h(SurfaceHost, { surface: links, props: { items: own }, open: true }),
        h(SurfaceHost, { surface: other, props: { items: own }, open: true }),
        h(Reader)
      ]
      expect((await render(page)).html).toContain('<i>')
      return new WeakRef(own)
    }
    const requests = await Promise.all(Array.from({ length: 20 }, request))

    setFlagsFromString('--expose-gc')
    const collectGarbage = runInNewContext('gc') as () => void
    // A `WeakRef` holds its target until the task that made it has ended
    await new Promise((resolve) => setTimeout(resolve))
    collectGarbage()
    // The last request can still be on the stack of the engine
    expect(requests.filter((own) => own.deref()).length).toBeLessThanOrEqual(1)
  })
})
