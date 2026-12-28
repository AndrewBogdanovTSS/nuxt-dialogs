/** The focus, the keys and the place once more, in the engines of Firefox and Safari. */
import { firefox, webkit } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { BUTTON, modals } from './static'
import { DIALOG, NARROW, visit, WIDE } from './visit'

describe.each([['Firefox', firefox], ['Safari', webkit]])('in the engine of %s', (_name, engine) => {
  let browser: Browser
  beforeAll(async () => {
    browser = await engine.launch()
  })
  afterAll(() => browser.close())

  /** Opens the example with the keyboard: Safari does not give the focus to a button that is clicked. */
  const start = async (name: string, viewport = NARROW) => {
    const visited = await visit(name, viewport, browser)
    const { page, rests, focused, complaints } = visited
    const button = (await page.textContent(BUTTON))?.trim()
    await page.focus(BUTTON)
    await page.keyboard.press('Enter')
    await rests()
    /** Escape closes it, and the button has the focus again. */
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
})
