import { chromium } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { serveApp } from './serve'

let browser: Browser
let site: Awaited<ReturnType<typeof serveApp>>

beforeAll(async () => {
  [site, browser] = await Promise.all([serveApp(), chromium.launch()])
})
afterAll(async () => {
  await browser.close()
  site.close()
})

const visit = async (path: string, width = 1280) => {
  const page = await browser.newPage({ viewport: { width, height: 760 } })
  page.setDefaultTimeout(5000)
  const complaints: string[] = []
  const visited: string[] = []
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) complaints.push(message.text())
  })
  page.on('pageerror', (error) => complaints.push(String(error)))
  page.on('framenavigated', (frame) => {
    const address = frame.url().replace(site.url(''), '')
    // The router also writes the scroll position to the entry it is on
    if (address !== visited.at(-1)) visited.push(address)
  })
  await page.goto(site.url(path))
  await page.waitForSelector('html[data-ready]')
  const go = (to: string) => page.click(`a:text-is("${to}")`)
  const gone = () => page.waitForSelector('.ask', { state: 'detached' })
  const end = async () => {
    expect(complaints).toEqual([])
    await page.close()
  }
  return { page, visited, go, gone, end }
}

describe('an app without Nuxt', () => {
  it.each([[1280, '.modal'], [400, '.panel']])('at a width of %i opens a surface in `%s`, and gets the answer', async (width, presentation) => {
    const { page, gone, end } = await visit('/', width)
    await page.click('#ask')
    await page.fill(`body > ${presentation} [name=name]`, 'Ada')
    await page.click('.ask button:text-is("Save")')
    await gone()
    expect(await page.textContent('output')).toBe('Ada')
    await end()
  })

  it('opens a surface by the name that `createHoverboard()` got for it', async () => {
    const { page, gone, end } = await visit('/')
    await page.click('#by-name')
    expect(await page.textContent('body > .modal .ask')).toContain('By name?')
    await page.click('.no')
    await gone()
    await end()
  })

  it('closes the surface on a new path, and keeps one that stays', async () => {
    const { page, go, gone, end } = await visit('/')
    await page.click('#menu')
    await page.click('#ask')
    await page.waitForSelector('.ask')
    await go('/shop')
    await gone()
    await page.waitForSelector('h1:text-is("Shop")')
    expect(await page.isVisible('nav')).toBe(true)
    expect(await page.textContent('#count')).toBe('1 open')
    await end()
  })

  it('has a surface that follows the query in the HTML, and closing it cleans the query once', async () => {
    const path = '/shop?product=1&color=red'
    expect(await site.htmlOf(path)).toContain('<h2>Product 1</h2>')
    const { page, visited, go, gone, end } = await visit(path)
    await page.click('.no')
    await gone()
    await page.waitForURL('**/shop?color=red')
    await go(path)
    await page.waitForSelector('.ask')
    await page.goBack()
    await gone()
    expect(visited).toEqual([path, '/shop?color=red', path, '/shop?color=red'])
    await end()
  })

  it('has a kept surface in the HTML, hidden, and takes over the same element', async () => {
    const html = await site.htmlOf('/')
    expect(html).toContain('<nav style="display:none;">')
    expect(html).toContain('href="/shoes"')
    const { page, end } = await visit('/')
    expect(await page.isVisible('nav')).toBe(false)
    await page.click('#menu')
    expect(await page.isVisible('nav >> text=/hats')).toBe(true)
    expect(await page.locator('nav').count()).toBe(1)
    await end()
  })

  it('gives each request surfaces of its own', async () => {
    const open = (product: number) => `<h2>Product ${product}</h2>`
    const [two, three] = await Promise.all([2, 3].map((product) => site.htmlOf(`/shop?product=${product}`)))
    expect([two?.includes(open(2)), two?.includes(open(3)), three?.includes(open(2)), three?.includes(open(3))]).toEqual([true, false, false, true])
    const shop = await site.htmlOf('/shop')
    expect(shop).not.toContain('<h2>')
    expect(shop).toContain('>0 open<')
  })
})
