import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import { BUTTON } from './static'
import { address, DIALOG, href, newPage, visit, WIDE } from './visit'

const button = (text: string) => `main button:text-is("${text}")`

describe('the page about the result', () => {
  it('shows a value with its type, and an answer without one', async () => {
    const { page, complaints, open, gone, result } = await visit('features/result')
    await open()
    await page.click(`${DIALOG} button:text-is("Green")`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: 'Green' })
    expect(await page.textContent('main p')).toContain('You chose: green. The picker is closed.')
    await page.click(button('An answer without a value'))
    await page.click(`${DIALOG} button:text-is("Delete")`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('shows the reasons that a user can cause', async () => {
    const { page, complaints, open, gone, result } = await visit('features/result')
    await open()
    expect(await page.textContent('main p')).toContain('The picker is open.')
    await page.click(`${DIALOG} button:text-is("None of them")`)
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    await page.click(button('Close it after a second'))
    await page.waitForSelector(DIALOG)
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
    await page.click(button('Replace it after a second'))
    await page.waitForSelector('[role=alertdialog]')
    await expect.poll(result).toEqual({ status: 'dismissed', reason: 'replaced' })
    await page.keyboard.press('Escape')
    await gone()
    expect(complaints).toEqual([])
    await page.close()
  })
})

describe('the page about the stack', () => {
  const start = async () => {
    const visited = await visit('features/stack')
    const { page, open } = visited
    const within = (title: string) => `${DIALOG}:has(h2:text-is("${title}"))`
    const listed = async () => (await page.locator('main ol li').allTextContents()).map((text) => text.trim())
    /** The quick shop asks who the guest is, after they have chosen a size. */
    const ask = async () => {
      await page.click(`${within('Linen shirt')} .button-main`)
      await page.waitForSelector(within('Sign in'))
    }
    const register = async () => {
      await page.click(`${within('Sign in')} button:text-is("New here?")`)
      await page.waitForSelector(within('New account'))
      await page.waitForSelector(within('Sign in'), { state: 'detached' })
    }
    /** The guest is in the quick shop again, with what they chose, and has bought nothing. */
    const isBack = async () => {
      await expect.poll(() => page.locator(DIALOG).count()).toBe(1)
      expect(await listed()).toEqual(['Quick shop, level 1, the top one'])
      expect(await page.inputValue('[name=size]')).toBe('L')
      expect(await visited.focused()).toBe('Add for €49')
      expect(await page.textContent('output')).toBe('It is open')
    }
    expect(await listed()).toEqual(['Nothing'])
    await open()
    await page.selectOption('[name=size]', 'L')
    await ask()
    return { ...visited, within, listed, ask, register, isBack }
  }
  const order = { name: 'Linen shirt', size: 'L', account: 'ada@example.com' }

  it('signing in stands on the quick shop, and then the purchase goes on with what was chosen', async () => {
    const { page, complaints, open, gone, result, within, listed } = await start()
    expect(await listed()).toEqual(['Quick shop, level 1', 'Sign in, level 2, the top one'])
    await page.fill('[name=email]', order.account)
    await page.click(`${within('Sign in')} .button-main`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: order })
    expect(await listed()).toEqual(['Nothing'])
    // Nobody asks somebody who has signed in
    await open()
    await page.click(`${within('Linen shirt')} .button-main`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: { ...order, size: 'M' } })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('a new account takes the place of signing in, and then the purchase goes on too', async () => {
    const { page, complaints, gone, result, within, listed, register } = await start()
    await page.fill('[name=email]', order.account)
    await register()
    expect(await listed()).toEqual(['Quick shop, level 1', 'New account, level 2, the top one'])
    expect(await page.inputValue('[name=email]')).toBe(order.account)
    await page.fill('[name=name]', 'Ada')
    await page.click(`${within('New account')} .button-main`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: order })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('whoever gives up is back in the quick shop, from both of them, and buys nothing', async () => {
    const { page, complaints, gone, result, ask, register, isBack } = await start()
    await page.keyboard.press('Escape')
    await isBack()
    await ask()
    await register()
    await page.keyboard.press('Escape')
    await isBack()
    await page.keyboard.press('Escape')
    await gone()
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(await page.textContent('main strong')).toBe('a guest')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('one button closes everything', async () => {
    const { page, complaints, gone, result, listed, register } = await start()
    await register()
    await page.click(`${DIALOG} button:text-is("Leave the shop")`)
    await gone()
    expect(await listed()).toEqual(['Nothing'])
    expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
    expect(complaints).toEqual([])
    await page.close()
  })
})

it('the page about the host has filters in a slot that change its list at once, and only a host sees what it provides', async () => {
  const { page, complaints, open, gone, result, label } = await visit('features/host')
  const clothes = () => page.locator('main ul li strong').allTextContents()
  const all = ['Linen shirt', 'Wool socks', 'Rain jacket', 'Cotton dress']
  expect(await clothes()).toEqual(all)
  await open()
  expect(await label()).toBe('Filters')
  await page.check('[name=size][value=XL]')
  expect(await clothes()).toEqual(['Rain jacket'])
  await expect.poll(label).toBe('Filters: XL')
  await page.check('[name=size][value=S]')
  expect(await clothes()).toEqual(['Linen shirt', 'Rain jacket', 'Cotton dress'])
  expect((await page.textContent(`${DIALOG} footer .button-main`))?.trim()).toBe('Show 3')
  await page.click(`${DIALOG} footer .button-main`)
  await gone()
  expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
  // The page has the choice, so it is still there the next time
  await page.click(button('With a title from open()'))
  expect(await label()).toBe('What fits you?')
  expect(await page.isChecked('[name=size][value=XL]')).toBe(true)
  await page.click(`${DIALOG} button:text-is("Reset")`)
  expect(await clothes()).toEqual(all)
  await page.keyboard.press('Escape')
  await gone()
  for (const [text, shop] of [['With a host here', 'this page'], ['Without one', 'nobody']] as const) {
    await page.click(button(text))
    expect(await page.textContent(`${DIALOG} p`)).toContain(`The shop comes from: ${shop}`)
    await page.keyboard.press('Escape')
    await gone()
  }
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about the context gets its answer from a button deep inside', async () => {
  const { page, complaints, open, gone, result } = await visit('features/context')
  await open()
  expect(await page.textContent(`${DIALOG} p.text-sm`)).toContain('with the presentation modal, at level 1')
  await page.click(`${DIALOG} button:text-is("Order now")`)
  await gone()
  expect(await result()).toEqual({ status: 'resolved', value: 4711 })
  // The same form in the page and in a modal
  const not = 'button:text-is("Not now")'
  expect(await page.locator(`main form ${not}`).count()).toBe(0)
  await page.click('main form button:text-is("Use it")')
  expect(await page.textContent('main [role=status]')).toContain('SPRING')
  await page.click(button('The same form in a modal'))
  await page.click(`${DIALOG} ${not}`)
  await gone()
  expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
  expect(complaints).toEqual([])
  await page.close()
})

describe('the page about loading', () => {
  it('waits for the content by default, and the button says so', async () => {
    const { page, complaints, open, gone, result } = await visit('features/loading')
    await page.click(BUTTON)
    expect((await page.textContent(BUTTON))?.trim()).toBe('Loading')
    // A second click opens no second one. The tool would wait until the button is enabled.
    await page.click(BUTTON, { force: true })
    expect(await page.locator(`${DIALOG}:visible`).count()).toBe(0)
    await page.waitForSelector(`${DIALOG} [name=city]`)
    expect(await page.locator(DIALOG).count()).toBe(1)
    await page.keyboard.press('Escape')
    await gone()
    // It waits again each time
    const start = Date.now()
    await open()
    expect(Date.now() - start).toBeGreaterThan(1000)
    await page.click(`${DIALOG} .button-main`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: 'Vienna' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each([['Show a skeleton', 150], ['Hold a size', 220], ['Hold the size md', 220]])('%s: the window is there at once, and then the content', async (text, height) => {
    const { page, complaints, rests, gone } = await visit('features/loading')
    await page.click(button(text))
    await rests()
    expect(await page.locator(`${DIALOG} [name=city]`).count()).toBe(0)
    expect((await page.locator(DIALOG).boundingBox())?.height).toBeGreaterThanOrEqual(height)
    expect(await page.getByRole('status', { name: 'Loading' }).count()).toBe(text === 'Show a skeleton' ? 1 : 0)
    await page.waitForSelector(`${DIALOG} [name=city]`)
    expect(await page.getByRole('status', { name: 'Loading' }).count()).toBe(0)
    await page.keyboard.press('Escape')
    await gone()
    expect(complaints).toEqual([])
    await page.close()
  })
})

it('the page about errors ends a surface that fails before it shows, and keeps one that fails later', async () => {
  const { page, complaints, gone, result } = await visit('features/error')
  await page.click(BUTTON)
  await expect.poll(async () => page.textContent('output')).toContain('"error"')
  expect(await result()).toEqual({ status: 'dismissed', reason: 'error', error: 'There is no stock data' })
  expect(await page.locator(DIALOG).count()).toBe(0)
  await page.click(button('Fail after a click'))
  await page.fill('[name=typed]', 'Ada')
  await page.click(`${DIALOG} .button-main`)
  await page.waitForTimeout(200)
  expect(await page.inputValue('[name=typed]')).toBe('Ada')
  await page.keyboard.press('Escape')
  await gone()
  expect(complaints.some((text) => text.includes('There is no stock data'))).toBe(true)
  expect(complaints.some((text) => text.includes('The button is broken'))).toBe(true)
  expect(complaints.filter((text) => !/no stock data|button is broken/.test(text))).toEqual([])
  await page.close()
})

it('the page about navigation loses its modal on a new page only, and the panel never', async () => {
  const { page, complaints, open, gone, result } = await visit('features/navigation')
  const back = async () => {
    await page.click(`nav a[${href('features/navigation')}]`)
    await page.waitForSelector('h1:text-is("Navigation")')
  }
  const isHome = () => page.waitForSelector('h1:has-text("above your page"), h1:has-text("with reka-ui")')
  await open()
  await page.click(`${DIALOG} a:text-is("A new query")`)
  await page.waitForURL('**/features/navigation?step=2')
  await page.waitForTimeout(300)
  expect(await page.locator(`${DIALOG}:visible`).count()).toBe(1)
  await page.click(`${DIALOG} a:text-is("Another page")`)
  await isHome()
  await gone()
  await back()
  expect(await result()).toEqual({ status: 'dismissed', reason: 'navigation' })
  await page.click(button('One that stays'))
  await page.click(`${DIALOG} a:text-is("Another page")`)
  await isHome()
  await page.waitForTimeout(300)
  await page.click(`${DIALOG} button:text-is("Close")`)
  await gone()
  await back()
  expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about the Back button closes its panel with it, and nothing stays in the history', async () => {
  const { page, complaints, open, rests, gone, result, go } = await visit('features/navigation')
  const come = () => go('Features', 'Back button')
  const isBefore = async () => {
    await page.goBack()
    await page.waitForSelector('h1:text-is("Navigation")')
  }
  await come()
  const here = page.url()
  await open()
  await page.goBack()
  await gone()
  expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
  expect(page.url()).toBe(here)
  await isBefore()

  await come()
  await open()
  await page.keyboard.press('Escape')
  await gone()
  await isBefore()

  await come()
  await page.click(button('Filters without it'))
  await rests()
  await isBefore()
  await gone()
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about the URL opens the product of the address, and closing it cleans the address', async () => {
  const { page, complaints, gone, result } = await visit('features/url?product=2&color=red')
  const shows = (name: string) => page.waitForSelector(`${DIALOG} h2:text-is("${name}")`)
  await shows('Wool socks')
  const steps = await page.evaluate(() => history.length)
  await page.keyboard.press('Escape')
  // While it leaves, it still has its product
  expect(await page.textContent(`${DIALOG} h2:not(.sr-only)`)).toContain('Wool socks')
  await gone()
  // The router takes its own time. On a busy machine the dialog can be gone first.
  await expect.poll(() => new URL(page.url()).search, { timeout: 5000 }).toBe('?color=red')
  expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
  // Closing is no step of its own, so the back button does not open it again
  expect(await page.evaluate(() => history.length)).toBe(steps)
  await page.click('main a:text-is("Rain jacket")')
  await shows('Rain jacket')
  expect(new URL(page.url()).search).toBe('?color=red&product=3')
  await page.goBack()
  await gone()
  expect(new URL(page.url()).search).toBe('?color=red')
  expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
  await page.goForward()
  await shows('Rain jacket')
  await page.click(`${DIALOG} .button-main`)
  await gone()
  expect(await result()).toEqual({ status: 'resolved', value: { name: 'Rain jacket', size: 'M' } })
  expect(complaints).toEqual([])
  await page.close()
})

describe('a surface that follows the query', () => {
  const start = async (address: string) => {
    const visited = await visit(`features/url${address}`)
    const shows = (name: string) => visited.page.waitForSelector(`${DIALOG} h2:text-is("${name}")`)
    const behind = () => visited.page.evaluate(() => location.search + location.hash)
    return { ...visited, shows, behind }
  }

  it('leaves the hash of the page where it is', async () => {
    const { page, complaints, gone, shows, behind } = await start('?product=2&color=red#__nuxt')
    await shows('Wool socks')
    await page.keyboard.press('Escape')
    await gone()
    await expect.poll(behind).toBe('?color=red#__nuxt')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('closes together with another one, and neither comes back', async () => {
    const { page, complaints, gone, shows, behind } = await start('?product=2&help=1&color=red')
    await shows('Wool socks')
    await shows('Help')
    // The windows cover the button, and the page does not hear the mouse
    await page.dispatchEvent(button('Close all'), 'click')
    await gone()
    await expect.poll(behind).toBe('?color=red')
    await page.waitForTimeout(200)
    expect(await behind()).toBe('?color=red')
    expect(await page.locator(DIALOG).count()).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each(['?product=9', '?product', '?product=', '?product=constructor'])('stays closed for `%s`', async (query) => {
    const { page, complaints } = await start(query)
    await page.waitForTimeout(200)
    expect(await page.locator(DIALOG).count()).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('takes the first of two values, and closing it takes both away', async () => {
    const { page, complaints, gone, shows, behind } = await start('?product=3&product=1')
    await shows('Rain jacket')
    await page.keyboard.press('Escape')
    await gone()
    await expect.poll(behind).toBe('')
    expect(complaints).toEqual([])
    await page.close()
  })
})

describe('a link that names a surface', () => {
  const start = async (hash = '', query = '?color=red') => {
    const visited = await visit(`features/url${query}${hash}`)
    const { page } = visited
    const shows = (text: string) => page.waitForSelector(`${DIALOG} :text-is("${text}")`)
    const follow = (text: string) => page.click(`main a:text-is("${text}")`)
    /** What the address has behind its path. */
    const address = () => page.evaluate(() => location.search + location.hash)
    return { ...visited, shows, follow, address }
  }

  it('opens it, and closing it takes the name out of the address and nothing else', async () => {
    const { page, complaints, gone, result, focused, shows, follow, address } = await start()
    // Nuxt goes to the top of a page whose hash is gone
    await page.setViewportSize({ width: 400, height: 300 })
    await page.locator('main a:text-is("Size guide")').scrollIntoViewIfNeeded()
    const top = await page.evaluate(() => scrollY)
    expect(top).toBeGreaterThan(0)
    await follow('Size guide')
    await shows('Size guide')
    expect(await address()).toBe('?color=red#modal=sizeGuide')
    const steps = await page.evaluate(() => history.length)
    await page.keyboard.press('Escape')
    await gone()
    await expect.poll(address).toBe('?color=red')
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    expect(await focused()).toBe('Size guide')
    expect(await page.evaluate(() => [history.length, scrollY])).toEqual([steps, top])
    // The same link once more
    await follow('Size guide')
    await shows('Size guide')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('opens it after a reload and with the buttons of the browser', async () => {
    const { page, complaints, gone, result, shows, follow, address } = await start()
    await follow('Delivery')
    await shows('Help')
    await page.goBack()
    await gone()
    expect(await address()).toBe('?color=red')
    expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
    await page.goForward()
    await shows('Help')
    expect(await address()).toBe('?color=red#modal=deliveryHelp')
    await page.reload()
    await shows('Help')
    await page.goBack()
    await gone()
    expect(await address()).toBe('?color=red')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('goes from one to the next, and stands above the one of the query', async () => {
    const { page, complaints, gone, shows, address } = await start('#modal=sizeGuide', '?product=2')
    await shows('Wool socks')
    await shows('Size guide')
    await page.evaluate(() => { location.hash = '#modal=deliveryHelp' })
    await shows('Help')
    await page.waitForSelector(`${DIALOG} :text-is("Size guide")`, { state: 'detached' })
    expect(await address()).toBe('?product=2#modal=deliveryHelp')
    await page.keyboard.press('Escape')
    await expect.poll(address).toBe('?product=2')
    // Until it has gone, it is the one that hears the key
    await page.waitForSelector(`${DIALOG} :text-is("Help")`, { state: 'detached' })
    await page.keyboard.press('Escape')
    await gone()
    await expect.poll(address).toBe('')
    expect(complaints).toEqual([])
    await page.close()
  })

  it.each(['colors', 'constructor', '__proto__', 'nothing'])('opens nothing for `%s`, which is not in the list', async (name) => {
    const { page, complaints, address } = await start(`#modal=${name}`)
    await expect.poll(address).toBe('?color=red')
    expect(await page.locator(DIALOG).count()).toBe(0)
    expect(await page.textContent('output')).toBe('Nobody has opened it yet')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('asks the app first, and leaves the other places of the page alone', async () => {
    const { page, complaints, gone, result, shows, follow, address } = await start('#source')
    expect(await address()).toBe('?color=red#source')
    await follow('Voucher for guests')
    await shows('Use it')
    await page.click(`${DIALOG} button:text-is("Use it")`)
    await gone()
    expect(await result()).toEqual({ status: 'resolved', value: 'SPRING' })
    await page.uncheck('[name=guest]')
    await follow('Voucher for guests')
    await expect.poll(address).toBe('?color=red')
    expect(await page.locator(DIALOG).count()).toBe(0)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('opens another surface when the app gives that one for the name', async () => {
    const { page, complaints, gone, result, shows, follow, address } = await start()
    await page.uncheck('[name=guest]')
    await follow('Welcome')
    await shows('Help')
    expect(await page.locator(`${DIALOG} [name=voucher]`).count()).toBe(0)
    expect(await address()).toBe('?color=red#modal=welcome')
    await page.keyboard.press('Escape')
    await gone()
    await expect.poll(address).toBe('?color=red')
    expect(await result()).toEqual({ status: 'dismissed', reason: 'user' })
    // The Back button closes that one too
    await follow('Welcome')
    await shows('Help')
    await page.goBack()
    await gone()
    expect(await address()).toBe('?color=red')
    expect(await result()).toEqual({ status: 'dismissed', reason: 'close' })
    await page.check('[name=guest]')
    await follow('Welcome')
    await page.waitForSelector(`${DIALOG} [name=voucher]`)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('stays open when the query changes, and leaves the address of the next page alone', async () => {
    const { page, complaints, gone, shows, address } = await start('#modal=deliveryHelp')
    const go = (to: string) => page.evaluate(async (to) => {
      await (window as unknown as { useNuxtApp: () => { $router: { push: (to: string) => Promise<unknown> } } }).useNuxtApp().$router.push(to)
    }, to)
    await shows('Help')
    const dialog = await page.waitForSelector(DIALOG)
    // The static host has added a slash to the path, and the router takes it away here
    expect(new URL(page.url()).pathname).toMatch(/\/$/)
    await go('/features/url?size=m#modal=deliveryHelp')
    expect(new URL(page.url()).pathname).toMatch(/url$/)
    await page.waitForTimeout(400)
    expect(await dialog.isVisible()).toBe(true)
    await go('/features/names?size=m#modal=sizeGuide')
    await page.waitForSelector('h1:text-is("Names")')
    await gone()
    await page.waitForTimeout(200)
    expect(await address()).toBe('?size=m#modal=sizeGuide')
    expect(complaints).toEqual([])
    await page.close()
  })
})

it('the page about the server has the closed menu and the open banner in its HTML', async () => {
  const html = await (await fetch(address('features/server'))).text()
  expect(/<nav[^>]*aria-label="Shop"[^>]*>/.exec(html)?.[0]).toContain('display:none')
  expect(html).toContain(href('presentations/side-panel'))
  expect(/<aside[^>]*>/.exec(html)?.[0]).toContain('aria-label="Spring sale"')
  const quiet = await newPage({ javaScriptEnabled: false })
  await quiet.goto(address('features/server'))
  expect(await quiet.getByRole('complementary', { name: 'Spring sale' }).isVisible()).toBe(true)
  await quiet.close()
  const { page, complaints, result } = await visit('features/server')
  await expect.poll(() => page.textContent('[data-html]')).toMatch(/<nav [^]*<aside /)
  await page.click('aside button:text-is("Use the code")')
  await page.waitForSelector('aside', { state: 'detached' })
  expect(await result()).toEqual({ status: 'resolved', value: 'SPRING20' })
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about layers has the surface and the card of the app, and the other surface of the layer', async () => {
  const { page, complaints, gone } = await visit('features/layers')
  for (const [name, title] of [['Welcome', 'Welcome from the app'], ['Contact', 'Contact from the layer']] as const) {
    await page.click(button(name))
    await page.waitForSelector(`[data-from=app] h2:text-is("${title}")`)
    await page.keyboard.press('Escape')
    await gone()
  }
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about names opens a surface with its props, and what the messages name', async () => {
  const { page, complaints, open, rests, box, gone, result } = await visit('features/names', { width: 1280, height: 760 })
  await open()
  await page.click(`${DIALOG} button:text-is("Green")`)
  await gone()
  expect(await result()).toEqual({ status: 'resolved', value: 'Green' })
  await page.click('main button:text-is("Our sizes have changed")')
  await page.waitForSelector(`${DIALOG} table`)
  await page.keyboard.press('Escape')
  await gone()
  await page.click('main button:text-is("We deliver to all of Vienna now")')
  await rests()
  expect(await box()).toMatchObject({ right: 0, bottom: 0 })
  await page.keyboard.press('Escape')
  await gone()
  // The same surface as an auto-import
  await page.click(button('Choose without the name'))
  await page.waitForSelector(button('It is open'))
  await page.click(`${DIALOG} button:text-is("White")`)
  await gone()
  expect(await result()).toEqual({ status: 'resolved', value: 'White' })
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about the hooks writes down each surface once', async () => {
  const { page, complaints, open, gone } = await visit('features/hooks')
  const log = async () => (await page.locator('main ol li').allTextContents()).map((text) => text.trim())
  await open()
  await page.click(`${DIALOG} button:text-is("Red")`)
  await gone()
  await open()
  await page.keyboard.press('Escape')
  await gone()
  const opened = 'surface:open, colors'
  const closed = 'surface:close, colors'
  expect(await log()).toEqual([opened, `${closed}, resolved`, opened, `${closed}, user`])
  expect(complaints).toEqual([])
  await page.close()
})

it('the page about the skill shows the one of the package, and copies the lines that the README has too', async () => {
  const { page, complaints, open, gone, result } = await visit('features/skill', WIDE, {
    newPage: (options) => newPage({ ...options, permissions: ['clipboard-read', 'clipboard-write'] })
  })
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  await open()
  expect(await page.textContent(`${DIALOG} pre`)).toBe(read('skills/vue-hoverboard/SKILL.md').trimEnd())
  await page.click(`${DIALOG} button:text-is("Copy the lines")`)
  await gone()
  expect(await result()).toEqual({ status: 'resolved', value: 'copied' })
  const lines = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n')
  expect(lines).toContain('SKILL.md')
  expect(read('README.md')).toContain(lines)
  expect(complaints).toEqual([])
  await page.close()
})
