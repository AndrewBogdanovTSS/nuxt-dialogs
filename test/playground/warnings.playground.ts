import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { BUTTON, modals, root } from './static'

const DIALOG = ':is([role=dialog], [role=alertdialog], dialog)'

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
    for (const { name } of modals) {
      at = name
      await page.goto(url(`/${name}`), { waitUntil: 'hydration' })
      await page.click(BUTTON)
      await page.waitForSelector(DIALOG)
      await page.keyboard.press('Escape')
      await page.waitForSelector(DIALOG, { state: 'detached' })
    }
    expect(complaints).toEqual([])
    await page.close()
  }, 60_000)
})
