/** A toast says something and leaves by itself. Its queue and its timer are in `AppToast.vue`. */
import { describe, expect, it } from 'vite-plus/test'
import { DIALOG, href, visit } from './visit'

const start = async () => {
  const visited = await visit('presentations/toast', { width: 1280, height: 760 })
  const { page } = visited
  const region = page.getByRole('log', { name: 'Messages' })
  const click = (text: string) => page.click(`main button:text-is("${text}")`)
  const messages = async () => (await region.locator('p').allTextContents()).map((text) => text.trim())
  const shows = (...texts: string[]) => expect.poll(messages, { timeout: 5000 }).toEqual(texts)
  return { ...visited, region, click, messages, shows }
}

describe('a toast', () => {
  it('comes into a region that was there before, leaves the focus alone, and leaves by itself', async () => {
    const { page, complaints, region, click, shows, messages, focused } = await start()
    expect(await region.getAttribute('aria-live')).toBe('polite')
    expect(await messages()).toEqual([])
    await click('Save')
    await shows('Your changes are saved')
    const begin = Date.now()
    expect(await focused()).toBe('Save')
    await page.click(`nav a[${href('presentations/modal')}]`)
    await page.waitForSelector('h1:text-is("Modal")')
    expect(await messages()).toEqual(['Your changes are saved'])
    await page.goBack()
    await expect.poll(messages, { timeout: 8000 }).toEqual([])
    expect(Date.now() - begin).toBeGreaterThan(5000)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('shows three at once, and the next one when a place is free', async () => {
    const { page, complaints, region, click, messages, shows, result } = await start()
    for (const name of ['Invoice', 'Contract', 'Photo', 'Letter']) await click(`Delete ${name}`)
    await shows('Invoice is deleted', 'Contract is deleted', 'Photo is deleted')
    await page.waitForTimeout(400)
    expect(await messages()).toHaveLength(3)
    await region.getByRole('button', { name: 'Close the message' }).first().click()
    await shows('Contract is deleted', 'Photo is deleted', 'Letter is deleted')
    await region.getByRole('button', { name: 'Undo' }).last().click()
    await shows('Contract is deleted', 'Photo is deleted')
    expect(await result()).toEqual({ status: 'resolved' })
    expect(await page.locator('main li').allTextContents()).toEqual(['Delete Letter', 'Delete Recipe'].map((text) => expect.stringContaining(text)))
    expect(complaints).toEqual([])
    await page.close()
  })

  it('stays while the mouse is on it, and gets its whole time again', async () => {
    const { page, complaints, region, click, messages, shows } = await start()
    await click('Save')
    await shows('Your changes are saved')
    await region.locator('p').hover()
    await page.waitForTimeout(7000)
    expect(await messages()).toHaveLength(1)
    await page.mouse.move(10, 10)
    await page.waitForTimeout(4500)
    expect(await messages()).toHaveLength(1)
    await shows()
    expect(complaints).toEqual([])
    await page.close()
  }, 25_000)

  it('gives the focus back when somebody has gone to its button', async () => {
    const { page, complaints, region, shows, focused } = await start()
    await page.focus('main button:text-is("Stay until it is closed")')
    await page.keyboard.press('Enter')
    await shows('You are offline')
    await region.getByRole('button', { name: 'Close the message' }).focus()
    await page.keyboard.press('Enter')
    await shows()
    expect(await focused()).toBe('Stay until it is closed')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('waits behind a modal dialog, where nobody could hear it', async () => {
    const { page, complaints, click, messages, shows } = await start()
    await click('Open a dialog')
    await page.waitForSelector(DIALOG)
    const isModal = await page.evaluate(() => document.querySelector(':modal') !== null)
    await page.dispatchEvent('main button:text-is("Save")', 'click')
    await page.waitForTimeout(600)
    // `reka-ui` makes no element inert, and leaves live regions alone. There the message can come at once.
    expect(await messages()).toHaveLength(isModal ? 0 : 1)
    await page.keyboard.press('Escape')
    await shows('Your changes are saved')
    expect(complaints).toEqual([])
    await page.close()
  })
})
