import { fileURLToPath } from 'node:url'
import { setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

/** Vue says its warnings in development only, such as one about the hydration. */
describe('in development', async () => {
  await setup({ rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)), browser: true, dev: true, nuxtConfig: { devtools: { enabled: true } } })

  it('has nothing to complain about', async () => {
    const { page, complaints } = await openPage(url('/'))
    for (const button of ['#ask', '#ask-here', '#loose']) await page.click(button)
    await page.waitForFunction(() => document.querySelectorAll('.confirm').length === 3)
    await page.click('#close')
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('has a tab for DevTools, with the open surfaces and the results of those that have closed', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask')
    await page.waitForSelector('.confirm')
    await page.click('#close')
    await page.waitForSelector('.confirm', { state: 'detached' })
    // As DevTools do it: a frame in the page of the app, which gets the app when it has loaded
    await page.evaluate(async (src) => {
      const frame = Object.assign(document.createElement('iframe'), { src, id: 'tab' })
      document.body.append(frame)
      await new Promise((resolve) => frame.addEventListener('load', resolve))
      const app = window as { useNuxtApp?: () => unknown }
      Object.assign(frame.contentWindow ?? {}, { __NUXT_DEVTOOLS__: { host: { nuxt: app.useNuxtApp?.() } } })
    }, '/__vue-hoverboard/index.html')
    const tab = page.frameLocator('#tab')
    const texts = (id: string) => tab.locator(`#${id} tr:not(:first-child) td`).allTextContents()
    expect(await tab.locator('#open').textContent()).toBe('Nothing')
    await expect.poll(() => texts('past')).toEqual(['Confirm', expect.stringMatching(/\d/), '{"status":"dismissed","reason":"close"}'])
    await page.click('#ask')
    await expect.poll(() => texts('open')).toEqual(['Confirm', 'adaptive', 'stack', '1', 'yes', expect.stringMatching(/^\{/)])
    await page.click('#close')
    await expect.poll(() => tab.locator('#open').textContent()).toBe('Nothing')
    expect(await tab.locator('#past tr').count()).toBe(3)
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
