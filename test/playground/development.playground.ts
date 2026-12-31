import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import { afterAll, afterEach, describe, expect, it } from 'vite-plus/test'
import { root } from './static'

/** The tests edit files, so they do it in a copy. Git ignores it, and it finds the packages of the playground. */
const copy = `${root}/hot.local.d`
rmSync(copy, { recursive: true, force: true })
mkdirSync(copy)
for (const path of ['app', 'layers', 'breakpoints.ts', 'highlight.ts', 'uno.config.ts', 'nuxt.config.ts', 'package.json']) {
  cpSync(`${root}/${path}`, `${copy}/${path}`, { recursive: true })
}

const FORM = 'AddressForm.vue'
const BASE = 'BaseDialog.vue'
const before = new Map([FORM, BASE].map((name) => [name, readFileSync(`${copy}/app/components/${name}`, 'utf8')]))

/** Saves the file with other text in it. */
const edit = (name: string, from: string, to: string) => {
  const text = before.get(name) ?? ''
  expect(text).toContain(from)
  writeFileSync(`${copy}/app/components/${name}`, text.replace(from, () => to))
}

afterEach(() => {
  for (const [name, text] of before) writeFileSync(`${copy}/app/components/${name}`, text)
})
afterAll(() => {
  // The server can still hold a file for a moment
  rmSync(copy, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
})

/** Without an error handler, as every Nuxt app in development: an error stops Vue in the middle of its work. */
describe('in development', async () => {
  await setup({ rootDir: copy, browser: true, dev: true })

  const open = async () => {
    const page = await createPage()
    page.setDefaultTimeout(10_000)
    await page.goto(url('/one-component'), { waitUntil: 'hydration' })
    await page.click('main .button-main')
    await page.fill('dialog [name=name]', 'Ada')
    const result = () => page.textContent('output')
    const typed = () => page.inputValue('dialog [name=name]')
    return { page, result, typed }
  }

  it('a new template shows at once, and what was typed stays', async () => {
    const { page, typed } = await open()
    edit(FORM, 'Delivery address', 'Another address')
    await page.waitForSelector('dialog h2:text("Another address")')
    expect(await typed()).toBe('Ada')
    // The code of the file on the page is the new one after a reload
    await page.goto(url('/one-component'), { waitUntil: 'hydration' })
    expect(await page.textContent(`details:has(summary:text("${FORM}")) pre`)).toContain('Another address')
    await page.close()
  })

  it.each([
    ['dialog', FORM, "const address = reactive({ name: ''", "const address = reactive({ name: 'edited'", 'edited'],
    ['presentation', BASE, 'const show = ', 'const edited = true\nvoid edited\nconst show = ', '']
  ])('a new script of the %s starts it again, still open, and it can answer', async (_name, file, from, to, name) => {
    const { page, result, typed } = await open()
    edit(file, from, to)
    await expect.poll(typed, { timeout: 10_000 }).toBe(name)
    expect(await page.evaluate(() => document.querySelector('dialog')?.matches(':modal'))).toBe(true)
    await page.click('dialog .button-main')
    await page.waitForSelector('dialog', { state: 'detached' })
    expect(await result()).toContain('"resolved"')
    await page.close()
  })

  it('the page about the wrappers draws those that Vue really has around the component', async () => {
    const page = await createPage()
    page.setDefaultTimeout(10_000)
    await page.goto(url('/architecture/wrappers'), { waitUntil: 'hydration' })
    for (const host of ['automatic', 'placed', 'kept']) {
      for (const presentation of ['modal', 'none']) {
        await page.check(`[name=host][value=${host}]`)
        await page.check(`[name=presentation][value=${presentation}]`)
        await page.click('main .button-main')
        await page.waitForSelector('dialog:modal h2')
        const { drawn, real } = await page.evaluate(() => {
          interface Node { type: any, children?: unknown, component?: { subTree: Node }, suspense?: { activeBranch: Node } }
          interface Instance { vnode: Node, parent?: Instance, type: { name?: string } }
          /** The components of the package have no name in its build, except for the one that an app writes. */
          const nameOf = ({ type }: Node) => type.__isSuspense ? 'Suspense' : type.__isTeleport ? 'Teleport' : type.displayName ?? type.__name
            ?? (typeof type !== 'object' || type.__asyncLoader || type.name === 'BaseTransition' ? undefined : 'package')
          const inside = ({ component, suspense, children }: Node) =>
            component ? [component.subTree] : suspense ? [suspense.activeBranch] : Array.isArray(children) ? children as Node[] : []
          const wayTo = (name: string, node: Node): Node[] | undefined => {
            if (nameOf(node) === name) return [node]
            for (const next of inside(node)) {
              const way = next && wayTo(name, next)
              if (way) return [node, ...way]
            }
            return undefined
          }
          const boxes = [...document.querySelectorAll<HTMLElement>('[data-drawing], [data-drawing] [data-part]:first-child')]
          const drawn = boxes.map(({ dataset }) => dataset.owner === 'package' ? 'package' : /\w+/.exec(dataset.part ?? '')?.[0])
          let top = (document.querySelector('dialog:modal') as unknown as { __vueParentComponent: Instance }).__vueParentComponent
          while (top.parent && top.type.name !== 'SurfaceHost') top = top.parent
          const names = wayTo(drawn.at(-1) ?? '', top.vnode)?.map(nameOf) ?? []
          return { drawn, real: names.filter((name) => name && name !== 'BaseDialog') }
        })
        expect(drawn.length).toBeGreaterThan(5)
        expect(real, `${host}, ${presentation}`).toEqual(drawn)
        await page.click('dialog:modal .button')
        await page.waitForSelector('dialog:modal', { state: 'detached' })
      }
    }
    await page.close()
  })

  it('a script that throws closes the dialog with the reason `error`', async () => {
    const { page, result } = await open()
    edit(FORM, 'const address = ', "throw new Error('broken by the edit')\nconst address = ")
    await page.waitForSelector('dialog', { state: 'detached' })
    await expect.poll(result, { timeout: 10_000 }).toContain('"error"')
    await page.close()
  })
})
