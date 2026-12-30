import { chromium, webkit } from 'playwright'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test'
import { DIALOG, launch, NARROW, visit } from './visit'

let browser: Browser

const visitFocus = async () => {
  const visited = await visit('features/focus', NARROW, browser)
  const { page } = visited
  const click = (text: string) => page.click(`main button:text-is("${text}")`)
  /** The focus is on the button or the field with this name. */
  const isOn = (name: string) => expect.poll(visited.focused, { timeout: 4000 }).toBe(name)
  /** What gets the focus with a key, one after the other. */
  const press = async (key: string, times: number) => {
    const seen: unknown[] = []
    for (let count = 0; count < times; count++) {
      await page.keyboard.press(key)
      seen.push(await visited.focused())
    }
    return seen
  }
  /** Without the closed one that stays in the page. */
  const shown = () => page.locator(`${DIALOG}:visible`).count()
  const show = (count: number) => expect.poll(shown, { timeout: 4000 }).toBe(count)
  const rests = async () => {
    await page.waitForSelector(`${DIALOG}:visible`)
    await page.waitForFunction(() => !document.querySelector('[class*=surface-enter]'))
  }
  const isInside = () => page.evaluate((dialog) => document.activeElement?.closest(dialog)?.checkVisibility(), DIALOG)
  return { ...visited, click, isOn, press, shown, show, rests, isInside }
}
/** The buttons of the page around the examples. */
const OUTSIDE = ['In a modal', 'In a side panel', 'Write a note', 'Clear the note', 'First step', 'Wait for it', 'Show the window first']

// Safari is the one that treats the focus in its own way. `engines.playground.ts` has the main cases in Firefox.
describe.each([['Chromium', chromium], ['Safari', webkit]])('the page about the focus in the engine of %s', (name, engine) => {
  beforeAll(async () => {
    browser = await launch(engine)
  })
  afterAll(() => browser.close())

  it('a menu and a hint in a modal are reachable, and Escape closes one at a time', async () => {
    const { page, complaints, rests, click, isOn, press, shown, show, result } = await visitFocus()
    await click('In a modal')
    await rests()
    await isOn('text')
    await page.keyboard.press('Tab')
    await page.waitForSelector('[role=tooltip]:visible')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[role=tooltip]', { state: 'detached' })
    expect(await shown()).toBe(1)
    await page.keyboard.press('Tab')
    await isOn('Paper: Red')
    await page.keyboard.press('Enter')
    await isOn('Red')
    const seen = await press('Tab', 12)
    expect(seen).toContain('Green')
    expect(seen.filter((name) => OUTSIDE.includes(String(name)))).toEqual([])
    await page.focus(`${DIALOG} button:text-is("Blue")`)
    await page.keyboard.press('Escape')
    await isOn('Paper: Red')
    await show(1)
    await page.keyboard.press('Enter')
    await page.click(`${DIALOG} button:text-is("Blue")`)
    await isOn('Paper: Blue')
    await page.click(`${DIALOG} button:text-is("Wrap it")`)
    await show(0)
    await isOn('In a modal')
    expect(await result()).toEqual({ status: 'resolved', value: { text: '', paper: 'Blue' } })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('in a side panel Escape closes the menu first, and then the panel', async () => {
    const { page, complaints, rests, click, isOn, shown, show } = await visitFocus()
    await click('In a side panel')
    await rests()
    await page.click(`${DIALOG} button:text-is("Paper: Red")`)
    await isOn('Red')
    await page.keyboard.press('Escape')
    await isOn('Paper: Red')
    // Longer than a leave transition, in which the panel would still be visible
    await page.waitForTimeout(400)
    expect(await shown()).toBe(1)
    await page.keyboard.press('Escape')
    await show(0)
    await isOn('In a side panel')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a closed dialog that stays in the page is no stop for Tab, before and after it was open', async () => {
    const { page, complaints, click, isOn, press, show } = await visitFocus()
    expect(await page.locator('[name=note]').count()).toBe(1)
    for (let round = 0; round < 2; round++) {
      await page.focus('main button:text-is("Write a note")')
      expect(await press('Tab', 1)).toEqual(['Clear the note'])
      expect(await press('Shift+Tab', 1)).toEqual(['Write a note'])
      await click('Write a note')
      await isOn('note')
      await page.keyboard.press('Escape')
      await isOn('Write a note')
      await show(0)
    }
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the focus returns to the first button after a chain of steps', async () => {
    const { page, complaints, rests, click, isOn, show } = await visitFocus()
    await click('First step')
    for (const step of [1, 2]) {
      await page.click(`${DIALOG}:has(h2:text-is("Step ${step}")) button:has-text("in place of this")`)
      await page.waitForSelector(`${DIALOG} h2:text-is("Step ${step + 1}")`)
    }
    await show(1)
    await rests()
    await page.keyboard.press('Escape')
    await show(0)
    await isOn('First step')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the page behind keeps its height while it names what has the focus', async () => {
    const { page, complaints, click, rests, press } = await visitFocus()
    await click('First step')
    await rests()
    const heights = new Set<number>()
    for (let count = 0; count < 4; count++) {
      await press('Tab', 1)
      // The page names it a moment later
      await page.waitForTimeout(50)
      heights.add(await page.evaluate(() => document.documentElement.scrollHeight))
    }
    expect([...heights]).toHaveLength(1)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a lower step that closes takes nothing from the one above, and the focus still returns to the first button', async () => {
    const { page, complaints, click, isOn, isInside, press, shown, show } = await visitFocus()
    await click('First step')
    await page.click(`${DIALOG} button:has-text("closes after a second")`)
    await page.waitForSelector(`${DIALOG} h2:text-is("Step 2")`)
    expect(await shown()).toBe(2)
    await show(1)
    expect(await isInside()).toBe(true)
    expect((await press('Tab', 6)).filter((name) => OUTSIDE.includes(String(name)))).toEqual([])
    await page.click(`${DIALOG}:visible button:text-is("Close")`)
    await show(0)
    await isOn('First step')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('while content loads, the focus stays on the button, or is on the window', async () => {
    const { page, complaints, rests, click, isOn, focused, isInside, show } = await visitFocus()
    await click('Wait for it')
    await page.waitForTimeout(500)
    // Safari gives it to no button that is clicked, and the surface knows the button all the same
    if (name !== 'Safari') expect(await focused()).toBe('Wait for it')
    await isOn('city')
    await rests()
    await page.keyboard.press('Escape')
    await show(0)
    await isOn('Wait for it')
    await click('Show the window first')
    await rests()
    expect(await page.locator('[name=city]').count()).toBe(0)
    expect(await isInside()).toBe(true)
    await page.waitForSelector('[name=city]')
    expect(await isInside()).toBe(true)
    await expect.poll(async () => {
      await page.keyboard.press('Tab')
      return focused()
    }).toBe('city')
    await page.keyboard.press('Escape')
    await show(0)
    await isOn('Show the window first')
    expect(complaints).toEqual([])
    await page.close()
  })
})
