import { createSSRApp, defineAsyncComponent, defineComponent, h } from 'vue'
import type { VNodeChild } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createDialogs, defineDialog, DialogHost, useDialogContext, useDialogs } from '../src/runtime'
import type { DialogsOptions } from '../src/runtime'

declare module '../src/core/types' {
  interface DialogPresentations { modal: true, panel: true }
  interface DialogBreakpoints { md: true, lg: true }
}

const Links = defineComponent({
  props: { items: { type: Array as () => string[], default: () => [] } },
  setup: (props) => () => h('nav', props.items.map((href) => h('a', { href })))
})
const Frame = defineComponent({
  setup(_, { slots }) {
    const { isTop, level, open } = useDialogContext()
    return () => h('article', { 'data-context': [open.value, isTop.value, level.value].join() }, slots.default?.())
  }
})
const Broken = defineComponent({
  setup() {
    throw new Error('broken')
  }
})

const links = defineDialog(Links)
const items = ['/shoes']

/** The HTML of a page, without the comments that Vue leaves for the hydration. */
const render = async (page: () => VNodeChild, options: DialogsOptions = {}) => {
  const app = createSSRApp({ render: page }).use(createDialogs({ ssr: true, ...options }))
  const warnings: string[] = []
  app.config.warnHandler = (warning) => warnings.push(warning)
  const html = await renderToString(app)
  return { html: html.replace(/<!--.*?-->/g, ''), warnings }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the HTML of the server', () => {
  it('has the links of a closed kept dialog, hidden', async () => {
    const { html, warnings } = await render(() => h(DialogHost, { dialog: links, props: { items }, keepMounted: true }))
    expect(html).toBe('<nav style="display:none;"><a href="/shoes"></a></nav>')
    expect(warnings).toEqual([])
  })

  it('has nothing of a closed dialog that is not kept', async () => {
    const { html } = await render(() => h(DialogHost, { dialog: links, props: { items }, open: false }))
    expect(html).toBe('')
  })

  it.each([['', {}], [' and is kept', { keepMounted: true }]])('has a dialog that its model holds open%s, as the browser will show it', async (_name, more) => {
    const { html, warnings } = await render(
      () => h(DialogHost, { dialog: links, props: { items }, open: true, ...more }), { presentations: { adaptive: Frame } }
    )
    expect(html).toBe('<article data-context="true,true,1"><nav><a href="/shoes"></a></nav></article>')
    expect(warnings).toEqual([])
  })

  it('has the content of a lazy dialog', async () => {
    const lazy = defineDialog(defineAsyncComponent(async () => Links))
    const { html } = await render(() => h(DialogHost, { dialog: lazy, props: { items }, open: true }))
    expect(html).toBe('<nav><a href="/shoes"></a></nav>')
  })

  it('has no dialog whose presentation depends on the width, and says so', async () => {
    const byWidth = defineDialog(Links, { presentation: { base: 'panel', lg: 'modal' } })
    const names = { presentations: { panel: Frame, modal: Frame }, breakpoints: { lg: 1024 } }
    for (const more of [{ open: true }, { keepMounted: true }]) {
      const { html, warnings } = await render(() => h(DialogHost, { dialog: byWidth, ...more }), names)
      expect(html).toBe('')
      expect(warnings).toEqual([expect.stringContaining('names by breakpoint')])
    }
    const { warnings } = await render(() => h(DialogHost, { dialog: byWidth, open: false }), names)
    expect(warnings).toEqual([])
  })

  it('has no dialog that stands at an element', async () => {
    const anchored = defineDialog(Links, { anchor: () => document.querySelector('a') })
    const { html } = await render(() => h(DialogHost, { dialog: anchored, open: true }))
    expect(html).toBe('')
  })

  it('has the page without a dialog that fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { html } = await render(
      () => [h('h1'), h(DialogHost, { dialog: defineDialog(Broken), open: true })], { presentations: { adaptive: Frame } }
    )
    expect(html).toContain('<h1></h1>')
    expect(log).toHaveBeenCalledWith(new Error('broken'))
  })
})

it('an error of a closed kept dialog goes to the app', async () => {
  await expect(render(() => h(DialogHost, { dialog: defineDialog(Broken), keepMounted: true }))).rejects.toThrow('broken')
})

describe('on the server', () => {
  it('open() settles with the reason `ssr`, also when the dialog has a host, and no listener hears of anything', async () => {
    const seen = vi.fn()
    const results: unknown[] = []
    const Page = defineComponent({
      setup() {
        const { open } = useDialogs()
        return () => [
          h(DialogHost, { dialog: links, props: { items }, open: true }),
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
      h(DialogHost, { dialog: links, props: { items: [id] }, open: true }),
      h(defineComponent({
        async setup() {
          const { stack } = useDialogs()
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
})
