import { fileURLToPath } from 'node:url'
import { setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

/** Vue says its warnings in development only, such as one about the hydration. */
describe('in development', async () => {
  await setup({ rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)), browser: true, dev: true })

  it('has nothing to complain about', async () => {
    const { page, complaints } = await openPage(url('/'))
    for (const button of ['#ask', '#ask-here', '#loose']) await page.click(button)
    await page.waitForFunction(() => document.querySelectorAll('.confirm').length === 3)
    await page.click('#close')
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('hydrates the surfaces of the server without a warning', async () => {
    const { page, complaints } = await openPage(url('/server?banner=1'))
    expect(await page.textContent('.modal h2')).toBe('Sale 1')
    await page.click('.modal .no')
    await page.waitForSelector('.modal', { state: 'detached' })
    await page.click('#menu')
    await page.waitForSelector('nav a', { state: 'visible' })
    expect(complaints).toEqual([])
    await page.close()
  })
})
