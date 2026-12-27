import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import { afterAll, afterEach, describe, expect, it } from 'vite-plus/test'
import { modals, root } from './static'

/** The tests edit files, so they do it in a copy. Git ignores it, and it finds the packages of the playground. */
const copy = `${root}/hot.local.d`
rmSync(copy, { recursive: true, force: true })
mkdirSync(copy)
for (const path of ['app', 'breakpoints.ts', 'uno.config.ts', 'nuxt.config.ts', 'package.json']) {
  cpSync(`${root}/${path}`, `${copy}/${path}`, { recursive: true })
}

const FORM = 'AddressForm.vue'
const MODAL = 'BaseModal.vue'
const before = new Map([FORM, MODAL].map((name) => [name, readFileSync(`${copy}/app/components/${name}`, 'utf8')]))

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

  it('no example has a warning, neither from Vue nor from `reka-ui`', async () => {
    const page = await createPage()
    page.setDefaultTimeout(10_000)
    const complaints: string[] = []
    let at = ''
    page.on('console', (message) => {
      if (['warning', 'error'].includes(message.type())) complaints.push(`${at}: ${message.text()}`)
    })
    page.on('pageerror', (error) => complaints.push(`${at}: ${String(error)}`))
    for (const { name, button, library } of modals) {
      at = `${name}, ${library}`
      await page.goto(url(`/${name}`), { waitUntil: 'hydration' })
      await page.click(button)
      await page.waitForSelector(':is([role=dialog], [role=alertdialog], dialog)')
      await page.keyboard.press('Escape')
      await page.waitForSelector(':is([role=dialog], [role=alertdialog], dialog)', { state: 'detached' })
    }
    expect(complaints).toEqual([])
    await page.close()
  }, 60_000)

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
    await page.close()
  })

  it.each([
    ['dialog', FORM, "const address = reactive({ name: ''", "const address = reactive({ name: 'edited'", 'edited'],
    ['presentation', MODAL, 'const show = ', 'const edited = true\nvoid edited\nconst show = ', '']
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

  it('a script that throws closes the dialog with the reason `error`', async () => {
    const { page, result } = await open()
    edit(FORM, 'const address = ', "throw new Error('broken by the edit')\nconst address = ")
    await page.waitForSelector('dialog', { state: 'detached' })
    await expect.poll(result, { timeout: 10_000 }).toContain('"error"')
    await page.close()
  })
})
