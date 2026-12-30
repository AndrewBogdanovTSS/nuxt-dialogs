/** The focus, the keys and the place once more, in the engines of Firefox and Safari. */
import { firefox, webkit } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { BUTTON, modals } from './static'
import { DIALOG, launch, NARROW, visit, WIDE } from './visit'

describe.each([['Firefox', firefox], ['Safari', webkit]])('in the engine of %s', (_name, engine) => {
  let browser: Browser
  beforeAll(async () => {
    browser = await launch(engine)
  })
  afterAll(() => browser.close())

  /** Opens the example with a click. Safari does not give the focus to the button then. */
  const start = async (name: string, viewport = NARROW) => {
    const visited = await visit(name, viewport, browser)
    const { page, open, focused, complaints } = visited
    const button = (await page.textContent(BUTTON))?.trim()
    await open()
    /** Escape closes it, and the button has the focus. */
    const leave = async () => {
      await page.keyboard.press('Escape')
      await visited.gone()
      expect(await visited.result()).toEqual({ status: 'dismissed', reason: 'user' })
      await expect.poll(focused).toBe(button)
      expect(complaints).toEqual([])
      await page.close()
    }
    return { ...visited, leave }
  }

  it.each(modals)('the modal of /$name holds the focus and gives it back', async ({ name, first }) => {
    const { page, focused, isInside, leave } = await start(name)
    await expect.poll(focused).toBe(first)
    for (const key of ['Shift+Tab', ...Array.from({ length: 8 }, () => 'Tab')]) {
      await page.keyboard.press(key)
      // The browser itself, with its address bar, is a stop of the native element
      if (await focused() !== undefined && !await page.evaluate(() => document.activeElement === document.body)) expect(await isInside()).toBe(true)
    }
    await leave()
  })

  it.each(['presentations/side-panel', 'presentations/popover'])('the surface of /%s takes the focus and gives it back', async (name) => {
    const { isInside, leave } = await start(name, WIDE)
    await expect.poll(isInside).toBe(true)
    await leave()
  })

  it('the cart stands below its button', async () => {
    const { page, leave } = await start('presentations/popover', WIDE)
    const [cart, button] = await Promise.all([DIALOG, BUTTON].map(async (selector) => page.locator(selector).boundingBox()))
    if (!cart || !button) throw new Error('One of them is not in the page')
    expect(cart.y - button.y - button.height).toBeCloseTo(8, 0)
    expect(cart.x + cart.width - button.x - button.width).toBeCloseTo(0, 0)
    await leave()
  })

  it('the mouse opens a mega menu and its click leaves it open, and a key closes it and gives the focus back', async () => {
    const { page, complaints } = await visit('presentations/mega-menu', WIDE, browser)
    const button = page.getByRole('button', { name: 'More for Women', exact: true })
    const menu = page.getByRole('navigation', { name: 'Women', exact: true })
    await page.locator('main header nav a:text-is("Women")').hover()
    await menu.waitFor()
    await button.click()
    await page.waitForTimeout(400)
    expect(await menu.isVisible()).toBe(true)
    await page.hover('main h1')
    await menu.waitFor({ state: 'hidden' })
    await button.focus()
    await page.keyboard.press('Enter')
    await menu.waitFor()
    await page.keyboard.press('Enter')
    await menu.waitFor({ state: 'hidden' })
    await page.keyboard.press('Enter')
    await menu.getByRole('link', { name: 'Boots', exact: true }).focus()
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'hidden' })
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe('More for Women')
    expect(complaints).toEqual([])
    await page.close()
  })
})
