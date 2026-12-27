import { fileURLToPath } from 'node:url'
import { $fetch, setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

describe('an app with server rendering', async () => {
  await setup({ rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)), browser: true })

  it('opens a lazy dialog without a host in `app.vue`, and gives its answer', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask')
    expect(await page.textContent('body > .confirm h2')).toBe('Delete?')
    expect(await page.textContent('.confirm p')).toBe('Hello from /')
    expect(await page.textContent('i')).toBe('1')
    await page.click('.confirm .yes')
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(await page.textContent('output')).toBe('true')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('renders a dialog in its `<DialogHost>`, and shares the stack', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask-here')
    expect(await page.textContent('#place .confirm h2')).toBe('Here?')
    await page.click('#loose')
    expect(await page.textContent('body > .confirm .yes')).toContain('Yes 2')
    await page.click('#close')
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(await page.textContent('output')).toBe('close')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('sends no dialog in the HTML', async () => {
    const html = await $fetch<string>('/')
    expect(html).toContain('id="ask"')
    expect(html).not.toContain('class="confirm"')
  })
})
