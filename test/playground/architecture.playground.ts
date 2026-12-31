/** The pages that draw how the package works. What they draw is compared with the code in `test/architecture.test.ts` and in `development.playground.ts`. */
import { describe, expect, it } from 'vite-plus/test'
import { isNative } from './static'
import { DIALOG, href, NARROW, visit, WIDE } from './visit'

it('the page about the parts shows what the chosen file uses, and what uses it', async () => {
  const { page, complaints } = await visit('architecture/parts', WIDE)
  const file = (name: string) => page.locator('main button', { hasText: name })
  await file('host.ts').last().click()
  expect(await file('context.ts').textContent()).toContain('used by host.ts')
  expect(await file('surface-host.ts').textContent()).toContain('uses host.ts')
  expect(await file('stack.ts').textContent()).not.toContain('host.ts')
  expect(await page.locator('[aria-pressed=true]').allTextContents()).toEqual([expect.stringContaining('host.ts')])
  expect(await page.textContent('[role=status] a')).toBe('core/host.ts')
  expect(await page.locator('output').count()).toBe(0)
  expect(complaints).toEqual([])
  await page.close()
})

describe('the page about the wrappers', () => {
  it.each([['automatic', 'modal'], ['automatic', 'none'], ['placed', 'modal'], ['placed', 'none'], ['kept', 'modal'], ['kept', 'none']])('opens the one that it draws: %s, %s', async (host, presentation) => {
    const { page, complaints, open, gone, result } = await visit('architecture/wrappers', WIDE)
    await page.check(`[name=host][value=${host}]`)
    await page.check(`[name=presentation][value=${presentation}]`)
    await open()
    const around = await page.locator(`${DIALOG} li`).allTextContents()
    // At the end of the page or where the host is, and the package has added no element
    const ofWindow = isNative ? ['dialog', 'div'] : ['div', 'div', 'div']
    if (host === 'automatic') expect(around).toEqual(['html', 'body', ...ofWindow])
    else expect(around.slice(around.indexOf('main'))).toEqual(['main', 'div', ...ofWindow])
    await page.click(`${DIALOG} button:text-is("Close")`)
    if (host === 'kept') await page.waitForSelector(DIALOG, { state: 'hidden' })
    else await gone()
    expect(await page.locator(DIALOG).count()).toBe(host === 'kept' ? 1 : 0)
    await expect.poll(result).toEqual({ status: 'dismissed', reason: 'user' })
    expect(complaints).toEqual([])
    await page.close()
  })
})

it('the page about the life of a surface gives each moment its time, in the order that it draws', async () => {
  const { page, complaints, open, gone, result } = await visit('architecture/life', WIDE)
  const moments = page.locator('[data-moment]')
  const times = async () => (await moments.allTextContents()).filter(Boolean).map((text) => Number.parseInt(text))
  expect(await moments.evaluateAll((all) => all.map((one) => one.dataset.moment))).toEqual(['open', 'hook', 'shown', 'answered', 'settled', 'closed', 'gone'])
  expect(await times()).toEqual([])
  await open()
  expect(await times()).toHaveLength(3)
  await page.click(`${DIALOG} button:text-is("Yes")`)
  await gone()
  await expect.poll(times).toHaveLength(7)
  const [start = -1, hook = -1, shown = -1, answered = -1, settled = -1, closed = -1, left = -1] = await times()
  // The promise and the hook come in the same moment, so a rounded time says nothing about their order
  const inOrder = [start, hook, shown, answered, Math.min(settled, closed), Math.max(settled, closed), left]
  expect(inOrder).toEqual([...inOrder].sort((one, other) => one - other))
  // The content waits for its data, and the answer does not wait for the window
  expect(shown).toBeGreaterThanOrEqual(400)
  expect(left - settled).toBeGreaterThan(100)
  expect(await result()).toEqual({ status: 'resolved', value: 'Yes' })
  expect(complaints).toEqual([])
  await page.close()
})

it.each(['parts', 'wrappers', 'life'])('the page /architecture/%s is not wider than a narrow screen', async (name) => {
  const { page } = await visit(`architecture/${name}`, NARROW)
  const right = await page.evaluate(() => Math.max(...[...document.querySelectorAll('main *')]
    .filter((element) => !element.closest('[role=group], pre')).map((element) => element.getBoundingClientRect().right)))
  expect(right).toBeLessThanOrEqual(NARROW.width)
  await page.close()
})

it.each([760, 1000, 1300])('the header names the chapter on the first page, also as the last one on a screen of %i pixels', async (height) => {
  const { page, complaints } = await visit('', { width: 1280, height })
  await page.click(`header a[${href('#architecture')}]`)
  const current = async () => (await page.locator('header nav [aria-current]').allTextContents()).map((name) => name.trim())
  // The page scrolls smoothly over all other chapters
  await expect.poll(current, { timeout: 5000 }).toEqual(['Architecture'])
  expect(complaints).toEqual([])
  await page.close()
})
