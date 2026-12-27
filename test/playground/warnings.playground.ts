import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { BUTTON, modals, others, root } from './static'

const SURFACE = ':is([role=dialog], [role=alertdialog], dialog, aside)'

/** Only a development server says what Vue and the libraries do not like. */
describe('in development', async () => {
  await setup({ rootDir: root, browser: true, dev: true })

  it('no example has a warning', async () => {
    const page = await createPage()
    page.setDefaultTimeout(10_000)
    const complaints: string[] = []
    let at = ''
    page.on('console', (message) => {
      if (['warning', 'error'].includes(message.type())) complaints.push(`${at}: ${message.text()}`)
    })
    page.on('pageerror', (error) => complaints.push(`${at}: ${String(error)}`))
    for (const name of [...modals.map((modal) => modal.name), ...others]) {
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
  }, 60_000)
})
