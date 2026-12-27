import { fileURLToPath } from 'node:url'
import { setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

/** The page `/navigation` of the fixture, with a dialog that closes and one that stays. */
const begin = async () => {
  const { page, complaints } = await openPage(url('/navigation'))
  const shown = () => page.locator('.confirm h2').allTextContents()
  const shows = (...expected: string[]) => expect.poll(shown).toEqual(expected)
  const go = (to: string) => page.click(`a:text-is("${to}")`)
  const log = () => page.textContent('pre')
  await page.click('#closes')
  await page.click('#stays')
  await shows('closes', 'stays')
  return { page, complaints, shown, shows, go, log }
}

describe('a navigation', async () => {
  await setup({ rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)), browser: true })

  it('closes the dialogs when the path changes, except those that stay and those of the new page', async () => {
    const { page, complaints, shows, go, log } = await begin()
    await go('/arrival')
    await shows('stays', 'hello')
    expect(await log()).toBe('closes: navigation')
    await page.goBack()
    await shows('stays')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('closes nothing for a new query or hash, or when the app refuses it', async () => {
    const { page, complaints, shown, go, log } = await begin()
    for (const [to, end] of [['?step=1', '?step=1'], ['#end', '#end'], ['/refused', '#end']] as const) {
      await go(to)
      await page.waitForURL((address) => address.href.endsWith(end))
    }
    // Long enough for a dialog to be gone
    await page.waitForTimeout(100)
    expect(await shown()).toEqual(['closes', 'stays'])
    expect(await log()).toBe('')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('leaves a dialog open that a middleware of the app opened before it sent the user elsewhere', async () => {
    const { page, complaints, shows, go, log } = await begin()
    await go('/moved')
    await shows('stays', 'why', 'hello')
    expect(await log()).toBe('closes: navigation')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('leaves a dialog open that opened while the app was on its way', async () => {
    const { page, complaints, shows, go, log } = await begin()
    await go('/slow')
    await page.click('#late')
    await shows('closes', 'stays', 'late')
    await page.evaluate(() => dispatchEvent(new Event('go')))
    await shows('stays', 'late')
    expect(await log()).toBe('closes: navigation')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('counts from the last navigation when it overtakes another', async () => {
    const { page, complaints, shows, go, log } = await begin()
    await go('/slow')
    await page.click('#late')
    await shows('closes', 'stays', 'late')
    await go('/arrival')
    await shows('stays', 'hello')
    expect(await log()).toBe('late: navigation, closes: navigation')
    await page.evaluate(() => dispatchEvent(new Event('go')))
    await page.waitForTimeout(100)
    await shows('stays', 'hello')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('closes every dialog when the error page takes the place of the app', async () => {
    const { page, shows, log } = await begin()
    await page.click('#break')
    await shows('sorry')
    await page.click('#recover')
    await page.evaluate(() => dispatchEvent(new Event('go')))
    await page.waitForSelector('h1')
    await shows()
    expect(await log()).toBe('stays: unmounted, closes: unmounted')
    await page.close()
  })
})
