/** Opens a page of the playground in Chromium, with what the tests ask it again and again. */
import process from 'node:process'
import { chromium } from 'playwright'
import type { Browser, BrowserContextOptions, BrowserType } from 'playwright'
import { afterAll, beforeAll } from 'vite-plus/test'
import { BASE, BUTTON } from './static'

export const NARROW = { width: 400, height: 760 }
export const WIDE = { width: 1280, height: 760 }
export const DIALOG = ':is([role=dialog], [role=alertdialog], dialog)'

/** `build.ts` has built the playground once for all files, and serves it. */
export const address = (page: string) => `${process.env.PLAYGROUND_ADDRESS}${page}`

/**
 * Starts a browser and opens one page in it. In CI on Windows, Firefox takes up to six seconds for its first page. That
 * belongs to the start of the browser, and not to the five seconds that a test gives a page.
 */
export const launch = async (engine: BrowserType) => {
  const started = await engine.launch()
  const page = await started.newPage()
  await page.goto(address(''), { timeout: 60_000 })
  await page.close()
  return started
}

let browser: Browser

beforeAll(async () => {
  browser = await launch(chromium)
})
afterAll(() => browser.close())

export const newPage = (options?: BrowserContextOptions) => browser.newPage(options)

/** The attribute of a link to a page. */
export const href = (page: string) => `href="${BASE}${page}"`

/** In Chromium, unless the test brings another browser. */
export const visit = async (name: string, viewport = NARROW, within: Pick<Browser, 'newPage'> = browser) => {
  const page = await within.newPage({ viewport })
  page.setDefaultTimeout(5000)
  const complaints: string[] = []
  page.on('console', (message) => {
    // WebKit and Firefox complain about files that Nuxt loads early, for the next page or on a busy machine
    if (['warning', 'error'].includes(message.type()) && !/preloaded (?:using|with) link preload/.test(message.text())) complaints.push(message.text())
  })
  page.on('pageerror', (error) => complaints.push(String(error)))
  await page.goto(address(name), { waitUntil: 'load' })
  // Before the hydration a click does nothing
  await page.waitForFunction(() => (window as { useNuxtApp?: () => { isHydrating?: boolean } }).useNuxtApp?.().isHydrating === false)
  /**
   * It stands still when its enter transition has ended. Vue takes the class away after the time in the CSS, and on a busy
   * machine the browser has begun later than that. The backdrop may go on: it does not move. The rest of the page comes in
   * with a motion of its own, which only counts when the surface stands in it.
   */
  const rests = async () => {
    await page.waitForSelector(DIALOG)
    await page.waitForFunction((dialog) => {
      const surfaces = [...document.querySelectorAll(dialog)]
      const moves = (target: Element | null) => surfaces.some((surface) => surface.contains(target) || target?.contains(surface))
      return !document.querySelector('[class*=surface-enter]') && document.getAnimations()
        .every(({ effect }) => !(effect instanceof KeyframeEffect) || effect.pseudoElement || effect.getTiming().iterations === Infinity || !moves(effect.target))
    }, DIALOG)
  }
  const open = async () => {
    await page.click(BUTTON)
    await rests()
  }
  const size = () => page.viewportSize() ?? viewport
  const box = async () => {
    const { x, y, width, height } = await page.locator(DIALOG).boundingBox() ?? { x: -1, y: -1, width: -1, height: -1 }
    // After a transition Chromium can give 40.000008 for 40. The `+ 0` makes a 0 of -0, which would not be equal to it.
    const round = (pixels: number) => Math.round(pixels * 100) / 100 + 0
    return { left: round(x), right: round(size().width - x - width), bottom: round(size().height - y - height) }
  }
  const gone = () => page.waitForSelector(DIALOG, { state: 'detached' })
  const result = async (): Promise<unknown> => JSON.parse(await page.textContent('output') ?? '')
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('name') ?? document.activeElement?.textContent?.trim())
  /** The name of the dialog for a screen reader. The native element has it as an attribute, `reka-ui` in an element of its own. */
  const label = () => page.locator(DIALOG).evaluate((element) =>
    element.getAttribute('aria-label') ?? document.getElementById(element.getAttribute('aria-labelledby') ?? '')?.textContent?.trim())
  const isInside = () => page.evaluate((dialog) => document.querySelector(dialog)?.contains(document.activeElement), DIALOG)
  /** How far the page goes when somebody turns the wheel. */
  const scrolls = async () => {
    const top = () => page.evaluate(() => window.scrollY)
    const before = await top()
    await page.mouse.move(200, 20)
    await page.mouse.wheel(0, before > 0 ? -100 : 100)
    await page.waitForTimeout(100)
    return Math.abs(await top() - before)
  }
  /** To another example, through the menu of its chapter in the header. */
  const go = async (chapter: string, name: string) => {
    await page.locator('body header').first().getByRole('button', { name: chapter, exact: true }).click()
    await page.locator('header').getByRole('navigation', { name: chapter, exact: true }).getByRole('link', { name }).click()
    await page.waitForSelector(`h1:text-is("${name}")`)
  }
  /** Where the heading of the page begins, which moves when the page gets wider. */
  const heading = async () => (await page.locator('main h1').boundingBox())?.width
  return { page, complaints, rests, open, box, gone, result, focused, label, isInside, scrolls, go, heading }
}
