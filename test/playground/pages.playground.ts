import { readFileSync } from 'node:fs'
import type { BrowserContextOptions, Page } from 'playwright'
import { describe, expect, it } from 'vite-plus/test'
import { breakpoints } from '../../playground/base/breakpoints'
import { BASE, BUTTON, isNative, modals, pages, sourceOf } from './static'
import { address, DIALOG, href, NARROW, newPage, visit, WIDE } from './visit'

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
  await page.getByRole('button', { name: 'Switch between light and dark' }).click()
  // The browser takes a picture of the light page first
  await page.waitForSelector('html.dark')
  const dark = await colors()
  expect(dark.length).toBeGreaterThan(3)
  expect(dark.filter((color) => light.includes(color))).toEqual([])
  expect(complaints).toEqual([])
  await page.close()
})

describe('the first page', () => {
  const cards = (page: Page) => page.locator('main nav a').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  /** The chapter that the header marks. */
  const current = async (page: Page) => (await page.locator('header nav [aria-current]').allTextContents()).map((name) => name.trim().toLowerCase())
  const hidden = (page: Page) => page.evaluate(() => [...document.querySelectorAll('main [data-reveal]')].filter((element) => getComputedStyle(element).opacity === '0').length)

  it('has one link to every example, and shows each when somebody gets to it', async () => {
    const { page, complaints } = await visit('', WIDE)
    const links = await cards(page)
    expect(new Set(links)).toEqual(new Set(pages.filter((name) => name !== '').map((name) => `${BASE}${name}`)))
    expect(links).toHaveLength(pages.length - 1)
    await expect.poll(() => hidden(page)).toBeGreaterThan(20)
    for (const chapter of ['strategies', 'presentations', 'features']) {
      await page.click(`header a[${href(`#${chapter}`)}]`)
      // The header covers the top of the page, so the chapter begins below it
      await expect.poll(async () => Math.round((await page.locator(`#${chapter}`).boundingBox())?.y ?? -1), { timeout: 5000 }).toBe(53)
      await expect.poll(() => current(page)).toEqual([chapter])
    }
    await page.locator('main nav a').last().scrollIntoViewIfNeeded()
    await expect.poll(() => hidden(page)).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('names one chapter in the header where two of them meet, whichever way somebody came', async () => {
    const { page, complaints } = await visit('', WIDE)
    /** Puts the beginning of the chapter at this part of the height of the screen, in one step. */
    const put = (chapter: string, part: number) => page.evaluate(([id, part]) => {
      const { top } = document.querySelector(`#${id}`)?.getBoundingClientRect() ?? { top: 0 }
      scrollBy({ top: top - innerHeight * part, behavior: 'instant' })
    }, [chapter, part] as const)
    await put('presentations', 0.3)
    await expect.poll(() => current(page)).toEqual(['presentations'])
    // Both are in the middle for a moment, and then the first one leaves again
    await put('presentations', 0.375)
    await page.waitForTimeout(100)
    await put('presentations', 0.3)
    await page.waitForTimeout(100)
    expect(await current(page)).toEqual(['presentations'])
    // Both come at once, and then the second one leaves
    await put('features', 0.3)
    await expect.poll(() => current(page)).toEqual(['features'])
    await put('presentations', 0.375)
    await page.waitForTimeout(100)
    await put('presentations', 0.45)
    await expect.poll(() => current(page)).toEqual(['strategies'])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('lets the name of an example grow out of its card, and go back into it', async () => {
    const { page, complaints } = await visit('', WIDE)
    // What the browser moves in each change of the page. It is over too soon to look at it from here.
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document)
      document.startViewTransition = (update) => {
        const transition = start(update)
        void transition.ready.then(() => {
          const parts = document.getAnimations().map(({ effect }) => effect instanceof KeyframeEffect ? effect.pseudoElement : null)
          document.body.dataset.moved = ['old', 'new'].filter((side) => parts.includes(`::view-transition-${side}(title)`)).join(' and ')
        })
        return transition
      }
    })
    const moved = () => page.evaluate(() => {
      const { moved } = document.body.dataset
      delete document.body.dataset.moved
      return moved
    })
    const card = page.locator('main nav a').nth(4)
    const name = (await card.textContent())?.trim()
    await card.click()
    await expect.poll(moved).toBe('old and new')
    expect(await page.getByRole('heading', { level: 1 }).textContent()).toBe(name)
    await page.goBack()
    await expect.poll(moved).toBe('old and new')
    // Everything on the first page is there at once, and the place where the reader was too
    expect(await hidden(page)).toBe(0)
    await expect.poll(() => card.evaluate((element) => element.getBoundingClientRect().top < innerHeight)).toBe(true)
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each([['without a script', { javaScriptEnabled: false }], ['for whoever asks for less motion', { reducedMotion: 'reduce' }]] as const)('shows everything %s', async (_name, options) => {
    const page = await newPage({ viewport: WIDE, ...options })
    await page.goto(address(''))
    await expect.poll(() => hidden(page)).toBe(0)
    expect(await page.getByRole('heading', { level: 1 }).ariaSnapshot()).toContain(isNative ? 'Every surface above your page' : 'vue-hoverboard with reka-ui')
    await page.close()
  })
})

describe('the menus of the chapters in the header', () => {
  const start = async (viewport: typeof NARROW, options: BrowserContextOptions = {}) => {
    const visited = await visit('features/context', viewport, { newPage: (more) => newPage({ ...more, ...options }) })
    const { page } = visited
    const button = (name: string) => page.locator('body header').first().getByRole('button', { name, exact: true })
    /** The names of the open ones, which the buttons know too. */
    const open = async () => {
      const names = await page.locator('header nav[aria-label=Chapters] nav').evaluateAll((menus) => menus.map((menu) => menu.getAttribute('aria-label')))
      const expanded = await page.locator('header nav[aria-label=Chapters] [aria-expanded=true]').allTextContents()
      return expanded.map((name) => name.trim()).join() === names.join() ? names : [names, expanded]
    }
    return { ...visited, button, open }
  }

  it('open for a finger, one at a time, and lead to every example of the chapter', async () => {
    const { page, complaints, button, open } = await start(NARROW, { hasTouch: true })
    await button('Features').tap()
    await expect.poll(open).toEqual(['Features'])
    await button('Presentations').tap()
    await expect.poll(open).toEqual(['Presentations'])
    const links = await page.locator('header nav nav li a').evaluateAll((all) => all.map((link) => link.getAttribute('href')))
    expect(links).toEqual(expect.arrayContaining(pages.filter((name) => name.startsWith('presentations/')).map((name) => `${BASE}${name}`)))
    // It stands below the header, over the whole width
    expect(await page.locator('header nav nav').boundingBox()).toMatchObject({ x: 0, y: 52, width: NARROW.width })
    await page.locator('header nav nav').getByRole('link', { name: 'Side panel' }).tap()
    await page.waitForSelector('h1:text-is("Side panel")')
    await expect.poll(open).toEqual([])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('open for the mouse and for the keyboard, and Escape gives the focus back', async () => {
    const { page, complaints, button, open, focused } = await start(WIDE)
    await button('Strategies').hover()
    await expect.poll(open).toEqual(['Strategies'])
    await button('Presentations').hover()
    await expect.poll(open).toEqual(['Presentations'])
    await page.hover('footer')
    await expect.poll(open).toEqual([])
    await button('Features').focus()
    await page.keyboard.press('Enter')
    await expect.poll(open).toEqual(['Features'])
    await page.keyboard.press('Tab')
    await expect.poll(focused).toBe('What a surface can do')
    await page.keyboard.press('Escape')
    await expect.poll(open).toEqual([])
    await expect.poll(focused).toBe('Features')
    expect(complaints).toEqual([])
    await page.close()
  })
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
    // The library leaves the region of the toasts alone, so it hides what is beside that and not the whole app.
    if (!isNative) {
      expect(await page.evaluate(() => ['body header', 'main'].map((part) => Boolean(document.querySelector(part)?.closest('[inert], [aria-hidden=true]'))))).toEqual([true, true])
    }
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
    const { page, complaints, gone, focused, go } = await visit('presentations/banner')
    const banner = page.getByRole('complementary', { name: 'Spring sale', exact: true })
    await page.click(BUTTON)
    await banner.waitFor()
    expect(await focused()).toBe('Show the offer')
    await page.click('main .button:text-is("Close the top surface")')
    await page.keyboard.press('Escape')
    await go('Presentations', 'Modal')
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

describe('the mega menu', () => {
  /** `first` runs in the page before its own scripts. */
  const start = async (viewport = WIDE, options: BrowserContextOptions = {}, first = () => {}) => {
    const visited = await visit('presentations/mega-menu', viewport, {
      newPage: async (more) => {
        const page = await newPage({ ...more, ...options })
        await page.addInitScript(first)
        return page
      }
    })
    const { page } = visited
    const entry = (title: string) => page.locator('main header nav > ul > li').filter({ has: page.locator(`> a:text-is("${title}")`) })
    const link = (title: string) => entry(title).locator('> a')
    const button = (title: string) => page.getByRole('button', { name: `More for ${title}`, exact: true })
    const menu = (title: string) => page.getByRole('navigation', { name: title, exact: true })
    /** Only this menu is open, or none, and the button and the header know it. */
    const shows = async (title?: string) => {
      await expect.poll(() => page.locator('main header nav nav').filter({ visible: true }).evaluateAll((menus) => menus.map((one) => one.getAttribute('aria-label'))))
        .toEqual(title === undefined ? [] : [title])
      for (const name of ['Women', 'Men', 'Kids']) expect(await button(name).getAttribute('aria-expanded')).toBe(String(name === title))
      await expect.poll(() => page.locator('main header').evaluate((header) => getComputedStyle(header).backgroundColor === 'rgba(0, 0, 0, 0)')).toBe(title === undefined)
    }
    /** Longer than each delay of the mouse. */
    const wait = () => page.waitForTimeout(400)
    const query = () => new URL(page.url()).search
    const label = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim())
    /** Vue keeps the listeners of an element under a symbol of that name. */
    const isHydrated = (title: string, name: string) => page.locator(`main header nav[aria-label="${title}"] a:text-is("${name}")`)
      .evaluate((element) => Object.getOwnPropertySymbols(element).some(({ description }) => description === '_vei'))
    /** Goes to a link in the open menu as people do, who need longer for that than its code. */
    const clickIn = async (title: string, name: string) => {
      await menu(title).getByRole('link', { name, exact: true }).hover()
      await expect.poll(() => isHydrated(title, name)).toBe(true)
      await menu(title).getByRole('link', { name, exact: true }).click()
    }
    return { ...visited, link, button, menu, shows, wait, query, label, isHydrated, clickIn }
  }

  it('has the links of every closed menu in the HTML of the server', async () => {
    const html = await (await fetch(address('presentations/mega-menu'))).text()
    for (const title of ['Women', 'Men', 'Kids']) {
      const closed = new RegExp(`<nav[^>]*aria-label="${title}"[^>]*display:none[\\s\\S]*?</nav>`).exec(html)?.[0]
      expect(closed).toContain(`?category=${title.toLowerCase()}&amp;kind=boots`)
      expect(closed).toContain(href('presentations/side-panel'))
    }
  })

  it('opens for the mouse, stays while that goes into it, and closes when it has left both', async () => {
    const { page, complaints, link, button, menu, shows, wait } = await start()
    await shows()
    // Somebody who only passes by opens nothing
    await link('Women').hover()
    await page.hover('main h1')
    await wait()
    await shows()
    await link('Women').hover()
    await shows('Women')
    await button('Women').click()
    await wait()
    await shows('Women')
    await menu('Women').getByRole('link', { name: 'Hats', exact: true }).hover()
    await wait()
    await shows('Women')
    await page.hover('main h1')
    await shows()
    expect(complaints).toEqual([])
    await page.close()
  })

  it('changes the query without a transition of the page, and goes to another page with one', async () => {
    const { page, complaints, link, query } = await start()
    // The address of the host ends with a slash and the one of the link does not, and it is the same page for both
    expect(new URL(page.url()).pathname).toMatch(/\/$/)
    await page.evaluate(() => {
      const begin = document.startViewTransition.bind(document)
      document.body.dataset.begun = '0'
      document.startViewTransition = (update) => {
        document.body.dataset.begun = String(Number(document.body.dataset.begun) + 1)
        return begin(update)
      }
    })
    const begun = () => page.evaluate(() => document.body.dataset.begun)
    await link('Women').click()
    await expect.poll(query).toBe('?category=women')
    expect(await begun()).toBe('0')
    await page.locator('nav a[href$="presentations/panel"]').first().click()
    await page.waitForSelector('h1:text-is("Panel")')
    expect(await begun()).toBe('1')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('has no empty moment on the way to the next entry', async () => {
    const { page, complaints, link, shows } = await start()
    await link('Women').hover()
    await shows('Women')
    await page.waitForTimeout(200)
    await page.evaluate(() => {
      const seen: number[] = []
      const above: string[] = []
      Object.assign(window, { seen, above })
      const look = () => {
        requestAnimationFrame(look)
        const menus = [...document.querySelectorAll('main header nav nav')].filter((menu) => menu.checkVisibility())
        seen.push(Math.max(0, ...menus.map((menu) => Number(getComputedStyle(menu).opacity))))
        const [last, next] = [true, false].map((isLeaving) => menus.find((menu) => menu.classList.contains('surface-leave-active') === isLeaving))
        if (last && next && Number(getComputedStyle(last).zIndex) >= Number(getComputedStyle(next).zIndex)) above.push(last.ariaLabel ?? '')
      }
      look()
    })
    for (const title of ['Men', 'Kids', 'Men']) {
      await link(title).hover()
      await shows(title)
    }
    // The last one leaves after the next one is there
    await page.waitForTimeout(300)
    const { seen, above } = await page.evaluate(() => {
      const { seen, above } = window as unknown as { seen: number[], above: string[] }
      return { seen, above }
    })
    expect(seen.length).toBeGreaterThan(10)
    // The next one covers it a frame before the end of its transition
    expect(Math.min(...seen)).toBeGreaterThan(0.95)
    // The one that leaves stays below, also when it is the later one in the page
    expect(above).toEqual([])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('closes with a link, also when only the query changes, and with one to another page', async () => {
    const { page, complaints, link, shows, wait, query, result, clickIn } = await start()
    let loads = 0
    page.on('load', () => loads++)
    await link('Women').hover()
    await shows('Women')
    await clickIn('Women', 'Boots')
    await shows()
    expect(query()).toBe('?category=women&kind=boots')
    expect(await result()).toEqual({ status: 'resolved', value: 'Boots' })
    await link('Men').hover()
    await shows('Men')
    // The mouse is still there, and the menu does not come back
    await link('Men').click()
    await wait()
    await shows()
    expect(query()).toBe('?category=men')
    await link('Kids').hover()
    await shows('Kids')
    await clickIn('Kids', 'Delivery')
    await page.waitForSelector('h1:text-is("Side panel")')
    expect(loads).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('opens with its button for the keyboard, and `Escape` gives the focus back', async () => {
    const { page, complaints, button, shows, label } = await start()
    await button('Women').focus()
    await page.keyboard.press('Enter')
    await shows('Women')
    expect(await page.locator(`#${await button('Women').getAttribute('aria-controls')}`).isVisible()).toBe(true)
    expect(await label()).toBe('More for Women')
    await page.keyboard.press('Enter')
    await shows()
    await page.keyboard.press('Enter')
    await shows('Women')
    await page.keyboard.press('Tab')
    expect(await label()).toBe('Dresses')
    await page.keyboard.press('Escape')
    await shows()
    expect(await label()).toBe('More for Women')
    // Past the last link the menu would cover what has the focus
    await page.keyboard.press('Enter')
    await shows('Women')
    for (let count = 0; count < 16; count++) await page.keyboard.press('Tab')
    expect(await label()).toBe('Men')
    await shows()
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a finger on the link goes to the category, and one on the button opens the menu', async () => {
    const { page, complaints, link, button, menu, shows, wait, query, isHydrated } = await start(WIDE, { hasTouch: true })
    await link('Women').tap()
    await wait()
    await shows()
    expect(query()).toBe('?category=women')
    await button('Men').tap()
    await shows('Men')
    await button('Kids').tap()
    await shows('Kids')
    await button('Kids').tap()
    await shows()
    // A finger gives no sign before it clicks, so the link has to be ready by then
    let loads = 0
    page.on('load', () => loads++)
    await button('Men').tap()
    await expect.poll(() => isHydrated('Men', 'Boots')).toBe(true)
    await menu('Men').getByRole('link', { name: 'Boots', exact: true }).tap()
    await shows()
    expect(query()).toBe('?category=men&kind=boots')
    await wait()
    expect(loads).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('its links wait with their hydration until the menu opens, and stay the ones of the server', async () => {
    const { page, complaints, link, shows, wait, isHydrated } = await start(WIDE, {}, () => {
      document.addEventListener('DOMContentLoaded', () => {
        Object.assign(window, { ofServer: [...document.querySelectorAll('main header nav nav a')] })
      })
    })
    await wait()
    expect(await isHydrated('Women', 'Boots')).toBe(false)
    await link('Women').hover()
    await shows('Women')
    await expect.poll(() => isHydrated('Women', 'Boots')).toBe(true)
    expect(await isHydrated('Men', 'Boots')).toBe(false)
    expect(await page.evaluate(() => {
      const { ofServer } = window as unknown as { ofServer: Element[] }
      return [ofServer.length > 0, ofServer.every((one) => one.isConnected)]
    })).toEqual([true, true])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a click that is faster than the code of the links loads the page of the link', async () => {
    const { page, link, menu, shows, query } = await start()
    await page.route('**/_nuxt/*.js', (route) => route.abort())
    await link('Women').hover()
    await shows('Women')
    await menu('Women').getByRole('link', { name: 'Boots', exact: true }).click()
    await expect.poll(query).toBe('?category=women&kind=boots')
    expect(await page.evaluate(() => (window as { useNuxtApp?: unknown }).useNuxtApp)).toBeUndefined()
    await page.close()
  })

  it('is a modal panel on a narrow screen, with the same links', async () => {
    const { page, complaints, rests, gone, box, focused, query, result } = await start(NARROW)
    expect(await page.locator('main header nav').filter({ visible: true }).count()).toBe(0)
    await page.click('main header button:text-is("Menu")')
    await rests()
    expect(await box()).toEqual({ left: 0, right: 40, bottom: 0 })
    await page.click(`${DIALOG} summary:text-is("Women")`)
    await page.click(`${DIALOG} details[open] a:text-is("Boots")`)
    await gone()
    expect(query()).toBe('?category=women&kind=boots')
    expect(await result()).toEqual({ status: 'resolved', value: 'Boots' })
    expect(await focused()).toBe('Menu')
    expect(complaints).toEqual([])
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
