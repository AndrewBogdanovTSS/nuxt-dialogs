import { readdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { breakpoints } from '../../playground/breakpoints'
import { root, servePlayground } from './static'

const NARROW = { width: 400, height: 760 }
const WIDE = { width: 1280, height: 760 }

let browser: Browser
let site: Awaited<ReturnType<typeof servePlayground>>

beforeAll(async () => {
  [site, browser] = await Promise.all([servePlayground(), chromium.launch()])
})
afterAll(async () => {
  await browser.close()
  site.close()
})

const visit = async (name: string, viewport = NARROW) => {
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(5000)
  const complaints: string[] = []
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) complaints.push(message.text())
  })
  page.on('pageerror', (error) => complaints.push(String(error)))
  await page.goto(site.url(`/${name}`), { waitUntil: 'networkidle' })
  const open = async () => {
    await page.click('main .button-main')
    await page.waitForSelector('dialog form')
    // It stands still when its enter transition has ended
    await page.waitForFunction(() => !document.querySelector('[class*=dialog-enter]'))
  }
  const box = async () => {
    const { x, y, width, height } = await page.locator('dialog').boundingBox() ?? { x: -1, y: -1, width: -1, height: -1 }
    return { left: x, right: viewportOf().width - x - width, bottom: viewportOf().height - y - height }
  }
  const viewportOf = () => page.viewportSize() ?? viewport
  const gone = () => page.waitForSelector('dialog', { state: 'detached' })
  const result = async (): Promise<unknown> => JSON.parse(await page.textContent('output') ?? '')
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('name') ?? document.activeElement?.textContent?.trim())
  return { page, complaints, open, box, gone, result, focused }
}

/** A sheet touches both sides and the bottom, a panel the right side, and a modal nothing. */
const SHEET = { left: 0, right: 0, bottom: 0 }
const isModal = ({ left, right, bottom }: typeof SHEET) => left > 0 && Math.abs(left - right) <= 1 && bottom > 0

const pages = readdirSync(`${root}/app/pages`).map((file) => file.replace(/\.vue$/, ''))
const examples = pages.filter((name) => name !== 'index')

describe('every page', () => {
  it.each(pages)('%s has nothing to complain about, and a link in the navigation', async (name) => {
    const path = name === 'index' ? '' : name
    const { page, complaints } = await visit(path)
    expect(await page.locator('main h1').count()).toBe(1)
    expect(await page.locator(`nav a[href="/${path}"]`).count()).toBe(1)
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each(examples)('%s shows its own source, the result and an answer', async (name) => {
    const { page, open, gone, result, focused } = await visit(name)
    const lines = (text: string | null) => text?.replaceAll('\r\n', '\n').trim()
    expect(lines(await page.textContent('details pre'))).toBe(lines(readFileSync(`${root}/app/pages/${name}.vue`, 'utf8')))
    await open()
    expect(await focused()).toBe('name')
    await page.keyboard.press('Escape')
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(await focused()).toBe('Edit the address')
    await page.close()
  })

  it.each(examples)('%s notices when the browser closes its dialog, as a `<form method="dialog">` does', async (name) => {
    const { page, open, gone, result } = await visit(name)
    await open()
    await page.evaluate(() => document.querySelector('dialog')?.close())
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    await page.close()
  })
})

describe('a form on two screens', () => {
  const answer = { status: 'resolved', value: { name: 'Ada', street: '', city: 'Vienna' } }

  it('one component gets its other look while it is open, and keeps what was typed', async () => {
    const { page, complaints, open, box, gone, result } = await visit('one-component')
    await open()
    await page.fill('[name=name]', 'Ada')
    expect(await box()).toEqual(SHEET)
    await page.setViewportSize(WIDE)
    expect(await box()).toSatisfy(isModal)
    expect(await page.inputValue('[name=name]')).toBe('Ada')
    await page.click('dialog .button-main')
    await gone()
    expect(await result()).toEqual(answer)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('independent ones keep the look that they opened with, and the next one has the other', async () => {
    const { page, complaints, open, box, gone, result } = await visit('independent')
    await open()
    await page.fill('[name=name]', 'Ada')
    expect(await box()).toEqual({ left: 40, right: 0, bottom: 0 })
    await page.setViewportSize(WIDE)
    expect(await box()).toEqual({ left: WIDE.width - 360, right: 0, bottom: 0 })
    expect(await page.inputValue('[name=name]')).toBe('Ada')
    await page.click('dialog .button-main')
    await gone()
    expect(await result()).toEqual(answer)
    await open()
    expect(await box()).toSatisfy(isModal)
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each(examples)('%s changes at the same width as the classes', async (name) => {
    for (const [width, isWide] of [[breakpoints.lg - 1, false], [breakpoints.lg, true]] as const) {
      const { page, open, box } = await visit(name, { width, height: 760 })
      await open()
      expect(isModal(await box())).toBe(isWide)
      // The form has two columns from `lg` on
      const top = async (field: string) => (await page.locator(`[name=${field}]`).boundingBox())?.y
      expect(await top('street') === await top('city')).toBe(isWide)
      await page.close()
    }
  })
})
