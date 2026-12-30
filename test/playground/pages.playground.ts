import { readFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { describe, expect, it } from 'vite-plus/test'
import { breakpoints } from '../../playground/base/breakpoints'
import { BASE, BUTTON, isNative, modals, pages, sourceOf } from './static'
import { address, DIALOG, href, newPage, visit, WIDE } from './visit'

/** A sheet touches both sides and the bottom, a panel the right side, and a modal nothing. */
const SHEET = { left: 0, right: 0, bottom: 0 }
const isModal = ({ left, right, bottom }: typeof SHEET) => left > 0 && Math.abs(left - right) <= 1 && bottom > 0

describe('every page', () => {
  it.each(pages)('/%s has nothing to complain about, a link in the navigation and its own source', async (name) => {
    const { page, complaints } = await visit(name)
    expect(await page.locator('main h1').count()).toBe(1)
    expect(await page.locator(`nav a[${href(name)}]`).count()).toBe(1)
    const lines = (text: string | null) => text?.replaceAll('\r\n', '\n').trim()
    if (name !== '') expect(lines(await page.textContent('details pre'))).toBe(lines(readFileSync(sourceOf(name), 'utf8')))
    expect(complaints).toEqual([])
    await page.close()
  })
})

it('the source has colors, and others on a dark page', async () => {
  const { page, complaints } = await visit('presentations/modal')
  const colors = () => page.evaluate(() =>
    [...new Set([...document.querySelectorAll('details[open] pre span')].map((part) => getComputedStyle(part).color))])
  const light = await colors()
  expect(light.length).toBeGreaterThan(3)
  await page.click('header button')
  const dark = await colors()
  expect(dark.length).toBeGreaterThan(3)
  expect(dark.filter((color) => light.includes(color))).toEqual([])
  expect(complaints).toEqual([])
  await page.close()
})

it('the browser finds the icon, under the address of the site too', async () => {
  const { page } = await visit('')
  const icon = await page.getAttribute('link[rel=icon]', 'href')
  expect(icon).toBe(`${BASE}icon.svg`)
  const answer = await page.request.get(new URL(icon ?? '', address('')).href)
  expect([answer.status(), answer.headers()['content-type']]).toEqual([200, 'image/svg+xml'])
  await page.close()
})

describe.each(modals)('the modal of /$name', ({ name, role, first }) => {
  it('has a role and a name, holds the focus and gives it back', async () => {
    const { page, complaints, open, gone, result, focused, isInside, ...dialog } = await visit(name)
    await open()
    const label = await dialog.label()
    expect(await page.getByRole(role, { name: label ?? 'none', exact: true }).count()).toBe(1)
    expect(await page.textContent(`${DIALOG} h2:not(.sr-only)`)).toContain(label)
    await expect.poll(focused).toBe(first)
    // A screen reader does not find the page behind. The element of the browser does that by itself.
    if (!isNative) expect(await page.locator('#__nuxt').evaluate((app: HTMLElement) => app.inert || app.ariaHidden === 'true')).toBe(true)
    for (const key of ['Shift+Tab', ...Array.from({ length: 8 }, () => 'Tab')]) {
      await page.keyboard.press(key)
      // The browser itself, with its address bar, is a stop of the native element
      if (await focused() !== undefined && !await page.evaluate(() => document.activeElement === document.body)) expect(await isInside()).toBe(true)
    }
    await page.keyboard.press('Escape')
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(await focused()).toBe((await page.textContent(BUTTON))?.trim())
    expect(complaints).toEqual([])
    await page.close()
  })

  it('locks the page behind, and a click there dismisses it unless it is an alert', async () => {
    const { page, open, gone, result, scrolls, heading } = await visit(name, { width: 400, height: 500 })
    const before = await heading()
    await open()
    expect(await scrolls()).toBe(0)
    expect(await heading()).toBe(before)
    await page.mouse.click(2, 2)
    if (role === 'alertdialog') {
      await page.waitForTimeout(100)
      expect(await page.locator(DIALOG).count()).toBe(1)
      const text = await page.locator(DIALOG).getAttribute('aria-describedby')
      expect(await page.textContent(`#${text}`)).toContain('gone for good')
      await page.keyboard.press('Escape')
    }
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(await scrolls()).toBeGreaterThan(0)
    await page.close()
  })

  it('the page behind gets dark and light again step by step', async () => {
    const { page, open, gone } = await visit(name)
    await page.evaluate((isNative) => {
      const seen: number[] = []
      Object.assign(window, { seen })
      const look = () => {
        requestAnimationFrame(look)
        const element = document.querySelector<HTMLElement>(isNative ? 'dialog' : '.backdrop')
        if (!element?.checkVisibility()) return
        const { opacity, boxShadow } = getComputedStyle(element)
        const backdrop = getComputedStyle(element, '::backdrop').backgroundColor
        const isLeaving = element.classList.contains('surface-leave-active')
        // From 0 to 1, whatever draws it
        if (!isNative) seen.push(Number(opacity))
        else if (element.matches(':modal')) seen.push(Number(/, ([\d.]+)\)$/.exec(backdrop)?.[1] ?? 1) / 0.4)
        else if (isLeaving) seen.push(boxShadow.includes('rgba(10, 10, 10, 0.4)') ? Number(opacity) : 0)
      }
      look()
    }, isNative)
    const seen = () => page.evaluate(() => (window as unknown as { seen: number[] }).seen.splice(0))
    const between = (values: number[]) => values.filter((value) => value > 0.05 && value < 0.95)
    await open()
    await page.waitForTimeout(500)
    const coming = await seen()
    expect(between(coming).length).toBeGreaterThan(2)
    expect(coming.at(-1)).toBeCloseTo(1)
    await page.keyboard.press('Escape')
    await gone()
    expect(between(await seen()).length).toBeGreaterThan(2)
    await page.close()
  })

  it.runIf(isNative)('notices when the browser closes it, as a `<form method="dialog">` does', async () => {
    const { page, open, gone, result } = await visit(name)
    await open()
    await page.evaluate(() => document.querySelector('dialog')?.close())
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    await page.close()
  })
})

describe('what does not block the page', () => {
  it('the side panel takes the focus and lets it go, and the page stays bright and usable', async () => {
    const { page, complaints, open, gone, result, focused, isInside, scrolls } = await visit('presentations/side-panel', { width: 900, height: 500 })
    await open()
    expect(await page.getByRole('dialog', { name: 'Help', exact: true }).count()).toBe(1)
    expect(await focused()).toBe('Close')
    expect(await scrolls()).toBeGreaterThan(0)
    await page.click('[name=postcode]')
    await page.keyboard.type('1060')
    expect(await page.inputValue('[name=postcode]')).toBe('1060')
    // The key belongs to the page now
    await page.keyboard.press('Escape')
    await page.waitForTimeout(100)
    expect(await page.locator('dialog:not(.surface-leave-active)').count()).toBe(1)
    await page.focus('dialog button')
    expect(await isInside()).toBe(true)
    const shadows = page.evaluate(() => new Promise<string[]>((resolve) => {
      const seen: string[] = []
      const look = () => {
        const element = document.querySelector('dialog')
        if (!element) return resolve(seen)
        if (element.classList.contains('surface-leave-active')) seen.push(getComputedStyle(element).boxShadow)
        requestAnimationFrame(look)
      }
      look()
    }))
    await page.keyboard.press('Escape')
    await gone()
    expect((await shadows).length).toBeGreaterThan(0)
    // The one that stands in for the backdrop of a modal
    expect((await shadows).filter((shadow) => shadow.includes('rgba(10, 10, 10, 0.4)'))).toEqual([])
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(await focused()).toBe('What is this for?')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the banner leaves the focus alone, and stays on another page, under a modal and with `closeTop()`', async () => {
    const { page, complaints, gone, focused } = await visit('presentations/banner')
    const banner = page.getByRole('complementary', { name: 'Spring sale', exact: true })
    await page.click(BUTTON)
    await banner.waitFor()
    expect(await focused()).toBe('Show the offer')
    await page.click('main .button:text-is("Close the top surface")')
    await page.keyboard.press('Escape')
    await page.click(`nav a[${href('presentations/modal')}]`)
    await page.waitForSelector('h1:text-is("Modal")')
    await page.click(BUTTON)
    await page.waitForSelector(DIALOG)
    await page.keyboard.press('Escape')
    await gone()
    await page.waitForTimeout(300)
    expect(await banner.count()).toBe(1)
    await banner.getByRole('button', { name: 'Close', exact: true }).click()
    await banner.waitFor({ state: 'detached' })
    expect(complaints).toEqual([])
    await page.close()
  })
})

describe('what stands at an element', () => {
  const boxOf = async (page: Page, selector: string) => {
    const box = await page.locator(selector).boundingBox() ?? { x: -1, y: -1, width: 0, height: 0 }
    return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height }
  }

  it('the cart is below its button, takes the focus, and closes with the button, a click outside and Escape', async () => {
    const { page, complaints, open, gone, result, focused, isInside } = await visit('presentations/popover', WIDE)
    await open()
    expect(await page.getByRole('dialog', { name: 'Your cart', exact: true }).count()).toBe(1)
    const [cart, button] = [await boxOf(page, DIALOG), await boxOf(page, BUTTON)]
    expect(cart.top - button.bottom).toBeCloseTo(8, 0)
    expect(cart.right - button.right).toBeCloseTo(0, 0)
    await expect.poll(isInside).toBe(true)
    await page.click(BUTTON)
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
    expect(await focused()).toBe('Cart (2)')
    await open()
    await page.click('main h1')
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    await open()
    await expect.poll(isInside).toBe(true)
    await page.keyboard.press('Escape')
    await gone()
    expect(await focused()).toBe('Cart (2)')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the cart waits for its content, and then takes the focus', async () => {
    let load = () => {}
    const loaded = new Promise<void>((resolve) => {
      load = resolve
    })
    const { page, complaints, rests, gone, isInside } = await visit('presentations/popover', WIDE, {
      newPage: async (options) => {
        const slow = await newPage(options)
        await slow.route('**/_nuxt/*.js', async (route) => {
          const response = await route.fetch()
          const body = await response.text()
          // The page has the same text in the source that it shows, next to the name of the file
          if (body.includes('Your cart') && !body.includes('MiniCart.vue')) await loaded
          await route.fulfill({ response, body })
        })
        return slow
      }
    })
    await page.click(BUTTON)
    await page.waitForTimeout(500)
    expect(await page.locator(DIALOG).filter({ visible: true }).count()).toBe(0)
    load()
    await page.waitForSelector(`${DIALOG} h2:text-is("Your cart")`)
    await rests()
    await expect.poll(isInside).toBe(true)
    await page.keyboard.press('Escape')
    await gone()
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the cart stays while a finger scrolls the page or a selection ends outside, and a tap outside closes it', async () => {
    const { page, complaints, open, gone, result } = await visit('presentations/popover', { width: 1280, height: 400 })
    const screen = await page.context().newCDPSession(page)
    /** One finger that touches the page, goes along these heights, and leaves. */
    const touch = async (from: number, ...along: number[]) => {
      await screen.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: from }] })
      for (const y of along) await screen.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300, y }] })
      // It stands still before it leaves. Otherwise the page goes on, and the next touch only stops that.
      if (along.length > 0) await page.waitForTimeout(200)
      await screen.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await open()
    await touch(300, 290, 280, 270, 260, 250, 240)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20)
    const cart = await boxOf(page, DIALOG)
    await page.mouse.move(cart.left + 20, cart.top + 20)
    await page.mouse.down()
    await page.mouse.move(300, 300)
    await page.mouse.up()
    await page.waitForTimeout(300)
    expect(await page.locator(DIALOG).count()).toBe(1)
    await touch(300)
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the cart is a modal panel on a narrow screen', async () => {
    const { page, complaints, open, box, gone, scrolls } = await visit('presentations/popover')
    await open()
    expect(await box()).toEqual({ left: 40, right: 0, bottom: 0 })
    expect(await scrolls()).toBe(0)
    await page.keyboard.press('Escape')
    await gone()
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the quick shop opens at the button that was clicked, and one click takes it to another', async () => {
    const { page, complaints, rests, gone, result } = await visit('presentations/popover', { width: 1280, height: 1000 })
    for (const at of [1, 3]) {
      const selector = `main li:nth-child(${at}) .button`
      await page.click(selector)
      await page.waitForSelector(`${DIALOG} h2:text-is("${at === 1 ? 'Linen shirt' : 'Rain jacket'}")`)
      await rests()
      const button = await boxOf(page, selector)
      await expect.poll(async () => (await boxOf(page, DIALOG)).top - button.bottom).toBeCloseTo(8, 0)
      const shop = await boxOf(page, DIALOG)
      expect(Math.min(Math.abs(shop.right - button.right), Math.abs(shop.left - button.left))).toBeLessThan(1)
    }
    // Escape belongs to the hint in it first
    await page.focus(`${DIALOG} button[aria-label="How does it fit?"]`)
    await page.getByRole('tooltip').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('tooltip').waitFor({ state: 'detached' })
    await page.waitForTimeout(300)
    await page.selectOption('[name=size]', 'L')
    await page.click(`${DIALOG} .button-main`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: { name: 'Rain jacket', size: 'L' } })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the mega menu has its links in the HTML, leaves the focus on the button, and closes on a new page', async () => {
    const html = await (await fetch(address('presentations/mega-menu'))).text()
    expect(/<nav[^>]*aria-label="Shop"[^>]*display:none[\s\S]*?<\/nav>/.exec(html)?.[0]).toContain(href('presentations/side-panel'))
    const { page, complaints, focused } = await visit('presentations/mega-menu')
    const menu = page.getByRole('navigation', { name: 'Shop', exact: true })
    const toggles = async (isOpen: boolean) => {
      await menu.waitFor({ state: isOpen ? 'visible' : 'hidden' })
      expect(await page.getAttribute(BUTTON, 'aria-expanded')).toBe(String(isOpen))
    }
    expect(await menu.count()).toBe(0)
    await page.click(BUTTON)
    await toggles(true)
    expect(await page.locator(`#${await page.getAttribute(BUTTON, 'aria-controls')}`).isVisible()).toBe(true)
    expect(await focused()).toBe('Shop')
    await page.click(BUTTON)
    await toggles(false)
    await page.click(BUTTON)
    await toggles(true)
    await page.keyboard.press('Tab')
    expect(await focused()).toBe('Adaptive')
    await page.keyboard.press('Escape')
    await toggles(false)
    expect(await focused()).toBe('Shop')
    await page.click(BUTTON)
    await menu.getByRole('link', { name: 'Banner', exact: true }).click()
    await page.waitForSelector('h1:text-is("Banner")')
    expect(await menu.count()).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('the tooltip shows for the mouse and the keyboard, and the mouse can go to it', async () => {
    const { page, complaints, focused } = await visit('presentations/tooltip', WIDE)
    const hint = page.getByRole('tooltip')
    const button = page.getByRole('button', { name: 'When on Saturday?' })
    await button.hover()
    await hint.waitFor()
    expect(await button.getAttribute('aria-describedby')).toBe(await hint.getAttribute('id'))
    expect((await boxOf(page, 'button[aria-describedby]')).top - (await boxOf(page, '[role=tooltip]')).bottom).toBeCloseTo(0, 0)
    await hint.hover()
    await page.waitForTimeout(200)
    expect(await hint.textContent()).toContain('Between 9 and 13')
    await page.hover('main h1')
    await hint.waitFor({ state: 'detached' })
    await button.focus()
    await hint.waitFor()
    await page.keyboard.press('Escape')
    await hint.waitFor({ state: 'detached' })
    expect(await focused()).toBe('?')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('in a modal, Escape closes the tooltip first and then the modal', async () => {
    const { page, complaints, open, gone, result } = await visit('presentations/tooltip')
    await open()
    await page.keyboard.press('Tab')
    const hint = page.getByRole('tooltip')
    await hint.waitFor()
    expect(await hint.textContent()).toContain('three digits')
    await page.keyboard.press('Escape')
    await hint.waitFor({ state: 'detached' })
    await page.waitForTimeout(300)
    expect(await page.locator(DIALOG).count()).toBe(1)
    await page.keyboard.press('Escape')
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(complaints).toEqual([])
    await page.close()
  })
})

describe('the panel', () => {
  const FOOTER = `${DIALOG} footer`

  it('is a sheet at the bottom of a narrow screen, and at the right side of a wide one, also while it is open', async () => {
    const { page, complaints, open, box, gone, result } = await visit('presentations/panel')
    await open()
    expect(await box()).toEqual(SHEET)
    await page.check('[name=size][value=S]')
    await page.setViewportSize({ width: breakpoints.lg - 1, height: 760 })
    await expect.poll(box).toEqual(SHEET)
    await page.setViewportSize({ width: breakpoints.lg, height: 760 })
    await expect.poll(box).toEqual({ left: breakpoints.lg - 360, right: 0, bottom: 0 })
    expect((await page.locator(DIALOG).boundingBox())?.height).toBe(760)
    expect(await page.isChecked('[name=size][value=S]')).toBe(true)
    await page.click(`${FOOTER} .button-main`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: ['M', 'S'] })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('takes another side and size from `open()`', async () => {
    const { page, complaints, rests, box, gone } = await visit('presentations/panel', WIDE)
    await page.click('main button:text-is("From the left, and larger")')
    await rests()
    expect(await box()).toEqual({ left: 0, right: WIDE.width - 512, bottom: 0 })
    await page.keyboard.press('Escape')
    await gone()
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each([['at the bottom', { width: 400, height: 260 }], ['at the side', { width: 1280, height: 260 }]])('%s, its header and its footer stay while the content scrolls', async (_where, viewport) => {
    const { page, open, gone, result, label, focused } = await visit('presentations/panel', viewport)
    await open()
    // An element inside that scrolls would get it in Chromium
    await expect.poll(focused).toBe('size')
    const tops = () => Promise.all([`${DIALOG} h2:not(.sr-only)`, `${DIALOG} [aria-label=Close]`, `${FOOTER} .button-main`, `${DIALOG} legend`]
      .map(async (part) => (await page.locator(part).boundingBox())?.y ?? NaN))
    const [heading, close, save, legend] = await tops()
    expect(await page.textContent(`${DIALOG} h2:not(.sr-only)`)).toContain(await label())
    // Nothing stands beside the panel, where nobody sees it
    expect(await page.locator(DIALOG).evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0)
    await page.locator(`${DIALOG} legend`).hover()
    await page.mouse.wheel(0, 60)
    await expect.poll(async () => (await tops())[3]).toBeLessThan(legend ?? 0)
    expect((await tops()).slice(0, 3)).toEqual([heading, close, save])
    expect(await page.locator(`${FOOTER} .button-main`).evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      return y + height <= innerHeight && document.elementFromPoint(x + width / 2, y + height / 2) === button
    })).toBe(true)
    await page.click(`${DIALOG} [aria-label=Close]`)
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    await page.close()
  })

  it.each(['independent', 'presentations/popover'])('has one heading, also around a content that has its own elsewhere: /%s', async (name) => {
    const { page, open } = await visit(name)
    await open()
    expect(await page.locator(`${DIALOG} h2:not(.sr-only)`).count()).toBe(1)
    await page.close()
  })
})

describe('a modal in the first HTML', () => {
  it('is visible without any script', async () => {
    const page = await newPage({ javaScriptEnabled: false })
    await page.goto(address('presentations/modal-in-html'))
    expect(await page.locator(`${DIALOG} h2:not(.sr-only)`).isVisible()).toBe(true)
    await page.close()
  })

  it('becomes modal after the hydration, and opens again', async () => {
    const { page, complaints, open, gone, result, focused, scrolls } = await visit('presentations/modal-in-html', { width: 400, height: 500 })
    await expect.poll(focused).toBe('name')
    expect(await scrolls()).toBe(0)
    await page.keyboard.press('Escape')
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    await open()
    await expect.poll(focused).toBe('name')
    expect(complaints).toEqual([])
    await page.close()
  })
})

describe('a form on two screens', () => {
  const answer = { status: 'resolved', value: { name: 'Ada', street: '', city: 'Vienna' } }

  it.each(['one-component', 'presentations/adaptive'])('one component gets its other look while it is open, and keeps what was typed: /%s', async (name) => {
    const { page, complaints, open, box, gone, result } = await visit(name)
    await open()
    await page.fill('[name=name]', 'Ada')
    expect(await box()).toEqual(SHEET)
    await page.setViewportSize(WIDE)
    await expect.poll(box).toSatisfy(isModal)
    expect(await page.inputValue('[name=name]')).toBe('Ada')
    await page.click(`${DIALOG} .button-main`)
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
    expect(await box()).toMatchObject({ right: 0, bottom: 0 })
    expect((await box()).left).toBeGreaterThan(WIDE.width / 2)
    expect(await page.inputValue('[name=name]')).toBe('Ada')
    await page.click(`${DIALOG} .button-main`)
    await gone()
    expect(await result()).toEqual(answer)
    await open()
    expect(await box()).toSatisfy(isModal)
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each(['one-component', 'independent'])('%s changes at the same width as the classes', async (name) => {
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
