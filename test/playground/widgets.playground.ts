/** What somebody else puts above a window stays usable, and does not close it. */
import { chromium, firefox, webkit } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { isNative } from './static'
import { DIALOG, launch, visit, WIDE } from './visit'

const CHAT = '.their-chat'
/** The chat covers a part of the window here, and stands beside it on the wide screen. */
const LOW = { width: 400, height: 420 }

// Only the second playground has the page: a native modal makes the chat inert
describe.runIf(!isNative).each([['Chromium', chromium], ['Firefox', firefox], ['Safari', webkit]])('a chat above a modal in the engine of %s', (_name, engine) => {
  let browser: Browser
  beforeAll(async () => {
    browser = await launch(engine)
  })
  afterAll(() => browser.close())

  const start = async (viewport = LOW) => {
    const visited = await visit('widgets', viewport, browser)
    const { page } = visited
    const toggleChat = () => page.click('main button:text-is("Show or hide the chat")')
    const isOpen = async () => {
      // Longer than the leave transition
      await page.waitForTimeout(400)
      return await page.locator(DIALOG).count() === 1
    }
    /** What gets the focus with a key, one after the other. */
    const press = async (key: string, times: number) => {
      const seen: unknown[] = []
      for (let count = 0; count < times; count++) {
        await page.keyboard.press(key)
        seen.push(await visited.focused())
      }
      return seen
    }
    return { ...visited, toggleChat, isOpen, press }
  }

  it.each([['above', LOW], ['beside', WIDE]])('a click in the chat %s the window works and leaves it open, and one on the backdrop closes it', async (where, viewport) => {
    const { page, complaints, open, gone, result, focused, toggleChat, isOpen } = await start(viewport)
    await toggleChat()
    await open()
    await expect.poll(focused).toBe('text')
    const [chat, window] = await Promise.all([CHAT, DIALOG].map(async (selector) => page.locator(selector).boundingBox()))
    if (!chat || !window) throw new Error('One of them is not in the page')
    expect(chat.y < window.y + window.height && chat.x < window.x + window.width).toBe(where === 'above')
    await page.click(`${CHAT} input`)
    await page.keyboard.type('Where is my order?')
    await page.click(`${CHAT} button`)
    expect(await page.textContent(`${CHAT} p`)).toBe('You asked: Where is my order?')
    expect(await isOpen()).toBe(true)
    await page.fill(`${DIALOG} [name=text]`, 'For Ada')
    await page.mouse.click(2, 2)
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('Tab goes from the window into the chat and back, and Escape in the chat leaves the window open', async () => {
    const { page, complaints, open, gone, focused, toggleChat, isOpen, press } = await start()
    await toggleChat()
    await open()
    await expect.poll(focused).toBe('text')
    const stops = ['?', 'Paper: Red', 'Wrap it', 'Cancel', 'question', 'Send', 'text']
    expect(await press('Tab', stops.length)).toEqual(stops)
    expect(await press('Shift+Tab', 1)).toEqual(['Send'])
    await page.keyboard.press('Escape')
    expect(await isOpen()).toBe(true)
    await page.focus(`${DIALOG} [name=text]`)
    await page.keyboard.press('Escape')
    await gone()
    await expect.poll(focused).toBe('Wrap it as a gift')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a menu in the window keeps the focus as in any other window, and Escape closes it first', async () => {
    const { page, complaints, open, gone, focused, toggleChat, isOpen, press } = await start()
    await toggleChat()
    await open()
    await page.click(`${DIALOG} button:text-is("Paper: Red")`)
    await expect.poll(focused).toBe('Red')
    expect(await press('Tab', 4)).toEqual(['Green', 'Blue', 'None of them', 'Red'])
    await page.keyboard.press('Escape')
    await expect.poll(focused).toBe('Paper: Red')
    expect(await isOpen()).toBe(true)
    await page.keyboard.press('Escape')
    await gone()
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the page behind is inert while the window is open, and the chat is not', async () => {
    const { page, open, gone, toggleChat } = await start()
    const areInert = () => page.evaluate((selectors) =>
      selectors.map((selector) => document.querySelector(selector)?.closest('[inert]') !== null), ['#__nuxt', CHAT])
    await toggleChat()
    await open()
    expect(await areInert()).toEqual([true, false])
    // With it, a screen reader would leave out the chat too
    expect(await page.locator(DIALOG).getAttribute('aria-modal')).toBeNull()
    await page.keyboard.press('Escape')
    await gone()
    expect(await areInert()).toEqual([false, false])
    await page.close()
  })

  it('a chat that comes later than the window is reachable too, and one that goes takes no focus along', async () => {
    const { page, complaints, open, focused, isOpen, isInside, press } = await start()
    await open()
    await expect.poll(focused).toBe('text')
    // Its button is on the page behind, which nobody can click now
    await page.evaluate(() => [...document.querySelectorAll('main button')].find((button) => button.textContent?.includes('chat'))?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
    await page.waitForSelector(CHAT)
    expect(await press('Tab', 5)).toContain('question')
    await page.click(`${CHAT} button`)
    expect(await isOpen()).toBe(true)
    await page.evaluate((chat) => document.querySelector(chat)?.remove(), CHAT)
    await press('Tab', 1)
    expect(await isInside()).toBe(true)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a selection that begins in the window and ends on the backdrop does not close it', async () => {
    const { page, open, isOpen } = await start(WIDE)
    await open()
    const window = await page.locator(DIALOG).boundingBox() ?? { x: 0, y: 0, width: 0, height: 0 }
    await page.mouse.move(window.x + 20, window.y + 20)
    await page.mouse.down()
    await page.mouse.move(20, 20)
    await page.mouse.up()
    expect(await isOpen()).toBe(true)
    await page.close()
  })
})
