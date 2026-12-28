import { fileURLToPath } from 'node:url'
import { setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

describe('an app without server rendering', async () => {
  await setup({ rootDir: fileURLToPath(new URL('../fixtures/spa', import.meta.url)), browser: true })

  it('opens a lazy surface with an async setup, and gives its answer', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#show')
    await page.click('body > .notice button')
    await page.waitForSelector('.notice', { state: 'detached' })
    expect(await page.textContent('output')).toBe('resolved')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('closes a surface with the Back button, and nothing stays in the history', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#query')
    await page.waitForURL('**/?step=1')
    for (const way of ['back', 'click']) {
      await page.click('#back')
      await page.waitForSelector('.notice')
      if (way === 'back') await page.goBack()
      else await page.click('body > .notice button')
      await page.waitForSelector('.notice', { state: 'detached' })
      expect(await page.textContent('output')).toBe(way === 'back' ? 'user' : 'resolved')
      expect(page.url()).toMatch(/\?step=1$/)
    }
    // The entry is there after a reload, and the surface is not
    const depth = () => page.evaluate(() => (history.state as { hoverboard?: number } | null)?.hoverboard)
    await page.click('#back')
    await expect.poll(depth).toBe(1)
    await page.reload()
    await expect.poll(depth).toBeUndefined()
    await page.waitForTimeout(300)
    await page.goBack()
    await page.waitForURL((address) => address.search === '')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('closes a surface on a new path, with the router of an app that has no pages', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#show')
    await page.waitForSelector('.notice')
    await page.click('#query')
    await page.waitForURL('**/?step=1')
    expect(await page.textContent('output')).toBe('none')
    await page.click('#path')
    await page.waitForSelector('.notice', { state: 'detached' })
    expect(await page.textContent('output')).toBe('navigation')
    expect(complaints).toEqual([])
    await page.close()
  })
})
