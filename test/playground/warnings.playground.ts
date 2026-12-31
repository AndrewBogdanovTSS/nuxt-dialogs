import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { BUTTON, modals, others, pages, root } from './static'

const SURFACE = ':is([role=dialog], [role=alertdialog], dialog, aside)'

/** Only a development server says what Vue and the libraries do not like. */
describe('in development', async () => {
  await setup({ rootDir: root, browser: true, dev: true })

  it('no page has a warning, and no example of a presentation', async () => {
    const page = await createPage()
    page.setDefaultTimeout(10_000)
    const complaints: string[] = []
    let at = ''
    page.on('console', (message) => {
      if (['warning', 'error'].includes(message.type())) complaints.push(`${at}: ${message.text()}`)
    })
    page.on('pageerror', (error) => complaints.push(`${at}: ${String(error)}`))
    const examples: string[] = [...modals.map((modal) => modal.name), ...others]
    for (const name of pages.filter((page) => !examples.includes(page))) {
      at = name
      await page.goto(url(`/${name}`), { waitUntil: 'hydration' })
    }
    for (const name of examples) {
      at = name
      await page.goto(url(`/${name}`), { waitUntil: 'hydration' })
      await page.click(BUTTON)
      await page.waitForSelector(SURFACE)
      if (modals.some((modal) => modal.name === name)) await page.keyboard.press('Escape')
      else await page.click(`${SURFACE} button:text-is("Close")`)
      await page.waitForSelector(SURFACE, { state: 'detached' })
    }
    expect(complaints).toEqual([])
    await page.close()
  }, 120_000)
})
