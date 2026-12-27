import { fileURLToPath } from 'node:url'
import { $fetch, setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

/** The page `/navigation` of the fixture, with a surface that closes and one that stays. */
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

  it('closes the surfaces when the path changes, except those that stay and those of the new page', async () => {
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
    // Long enough for a surface to be gone
    await page.waitForTimeout(100)
    expect(await shown()).toEqual(['closes', 'stays'])
    expect(await log()).toBe('')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('leaves a surface open that a middleware of the app opened before it sent the user elsewhere', async () => {
    const { page, complaints, shows, go, log } = await begin()
    await go('/moved')
    await shows('stays', 'why', 'hello')
    expect(await log()).toBe('closes: navigation')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('leaves a surface open that opened while the app was on its way', async () => {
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

  it('closes every surface when the error page takes the place of the app', async () => {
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

  describe('a surface that follows the URL', () => {
    const visit = async (path: string) => {
      const { page, complaints } = await openPage(url(path))
      const addresses = [path]
      const address = () => {
        const { pathname, search } = new URL(page.url())
        return pathname + search
      }
      page.on('framenavigated', () => {
        if (address() !== addresses.at(-1)) addresses.push(address())
      })
      return {
        page, complaints, addresses, address,
        shows: (...expected: string[]) => expect.poll(() => page.locator('.confirm h2').allTextContents()).toEqual(expected),
        go: (to: string) => page.click(`a:text-is("${to}")`)
      }
    }

    it('is in the HTML of a direct visit, and closing it cleans the query', async () => {
      expect(await $fetch<string>('/shop?product=1&color=red')).toContain('Product 1')
      const { page, complaints, addresses, address, shows } = await visit('/shop?product=1&color=red')
      await shows('Product 1')
      await page.click('.confirm .no')
      await shows()
      expect(address()).toBe('/shop?color=red')
      expect(addresses).toEqual(['/shop?product=1&color=red', '/shop?color=red'])
      expect(await page.textContent('pre')).toBe('resolved')
      expect(complaints).toEqual([])
      await page.close()
    })

    it('opens from a link, changes with the next one, and closes with the back button', async () => {
      const { page, complaints, addresses, shows, go } = await visit('/shop')
      await go('/shop?product=1&color=red')
      await shows('Product 1')
      await go('/shop?product=2&color=red')
      await shows('Product 2')
      await page.goBack()
      await shows('Product 1')
      await page.goBack()
      await shows()
      expect(addresses).toEqual(['/shop', '/shop?product=1&color=red', '/shop?product=2&color=red', '/shop?product=1&color=red', '/shop'])
      expect(await page.textContent('pre')).toBe('close')
      await page.goForward()
      await shows('Product 1')
      expect(complaints).toEqual([])
      await page.close()
    })

    it('starts no second navigation when the user leaves for a page that loads slowly', async () => {
      const { page, complaints, addresses, shows, go } = await visit('/shop?product=1&color=red')
      await shows('Product 1')
      await go('/later')
      await shows()
      await page.waitForSelector('h1')
      // A second one would have begun by now
      await page.waitForTimeout(100)
      expect(addresses).toEqual(['/shop?product=1&color=red', '/later'])
      expect(await page.textContent('pre')).toBe('navigation')
      await page.goBack()
      await shows('Product 1')
      expect(complaints).toEqual([])
      await page.close()
    })

    it('opens on a prerendered page after the hydration: that HTML knows no query', async () => {
      expect(await $fetch<string>('/static-shop?product=1&color=red')).not.toContain('Product 1')
      const { page, complaints, addresses, shows } = await visit('/static-shop?product=1&color=red')
      await shows('Product 1')
      await page.click('.confirm .no')
      await shows()
      expect(addresses).toEqual(['/static-shop?product=1&color=red', '/static-shop?color=red'])
      expect(complaints).toEqual([])
      await page.close()
    })

    it('can have a path of its own over a page that stays', async () => {
      const { page, complaints, addresses, shows, go } = await visit('/products')
      await page.fill('input', 'typed')
      // This one belongs to the page and not to the address, so it closes, and the page hears of that
      await page.click('#hint')
      await shows('Hint')
      await go('/products/1')
      await shows('Product 1')
      expect(await page.textContent('output')).toBe('false')
      await page.click('.confirm .no')
      await shows()
      await page.goBack()
      await shows('Product 1')
      await page.goBack()
      await shows()
      expect(await page.inputValue('input')).toBe('typed')
      expect(addresses).toEqual(['/products', '/products/1', '/products', '/products/1', '/products'])
      expect(await $fetch<string>('/products/1')).toContain('Product 1')
      expect(complaints).toEqual([])
      await page.close()
    })
  })
})
