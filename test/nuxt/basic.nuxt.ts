import { fileURLToPath } from 'node:url'
import { $fetch, setup, url } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vite-plus/test'
import { openPage } from './page'

describe('an app with server rendering', async () => {
  await setup({ rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)), browser: true })

  it('opens a lazy surface without a host in `app.vue`, and gives its answer', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask')
    expect(await page.textContent('body > .adaptive > .confirm h2')).toBe('Delete?')
    expect(await page.textContent('.confirm p')).toBe('Hello from /')
    expect(await page.textContent('i')).toBe('1')
    await page.click('.confirm .yes')
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(await page.textContent('output')).toBe('true')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('renders a surface in its `<SurfaceHost>`, and shares the stack', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#ask-here')
    expect(await page.textContent('#place > .adaptive > .confirm h2')).toBe('Here?')
    await page.click('#loose')
    expect(await page.textContent('body > .adaptive > .confirm .yes')).toContain('Yes 2')
    await page.click('#close')
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(await page.textContent('output')).toBe('close')
    expect(complaints).toEqual([])
    await page.close()
  })

  it('keeps what was typed when the screen changes: one component gets its new look, independent ones stay', async () => {
    const { page, complaints } = await openPage(url('/'))
    const left = (selector: string) => page.$eval(selector, (element) => element.getBoundingClientRect().left)
    for (const [button, small, wide] of [['#one', '.adaptive', '.adaptive'], ['#two', '.panel', '.modal']] as const) {
      await page.setViewportSize({ width: 500, height: 700 })
      await page.click(button)
      await page.fill(`body > ${small} input`, 'Kyiv')
      const before = await left(small)
      await page.setViewportSize({ width: 1200, height: 700 })
      expect(await page.inputValue(`body > ${small} input`)).toBe('Kyiv')
      expect(await page.locator('form').count()).toBe(1)
      if (button === '#one') expect([before, await left(small)]).toEqual([0, 100])
      await page.click('form button')
      await page.waitForSelector('form', { state: 'detached' })
      expect(await page.textContent('output')).toBe('Kyiv')
      await page.click(button)
      expect(await page.getAttribute(`body > ${wide}`, 'data-name')).toBe(wide.slice(1))
      await page.evaluate(() => document.querySelector<HTMLElement>('#close')?.click())
      await page.waitForSelector('form', { state: 'detached' })
    }
    expect(complaints).toEqual([])
    await page.close()
  })

  it('calls its hooks once for each surface that opens or closes', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#close-top')
    await page.click('#ask')
    await page.click('#ask-here')
    await page.click('#close-top')
    await page.click('#close')
    await page.waitForSelector('.confirm', { state: 'detached' })
    await page.click('#close-top')
    expect(await page.evaluate(() => (window as { hooks?: string[] }).hooks)).toEqual([
      'open Delete? 1', 'open Here? 2', 'close Here? close', 'close Delete? close'
    ])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('opens a surface by the name that `app/surfaces.ts` gives it, also from inside of it, and the hooks hear the name', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.click('#by-name')
    expect(await page.textContent('body > .modal > .confirm h2')).toBe('Sure?')
    await page.click('.confirm .again')
    await page.waitForSelector('h2:text-is("Really?")')
    await page.locator('.confirm .no').last().click()
    await page.waitForSelector('.confirm', { state: 'detached' })
    expect(await page.textContent('output')).toBe('sure false')
    expect(await page.evaluate(() => (window as { hooks?: string[] }).hooks)).toEqual([
      'open sure Sure? 1', 'open sure Really? 2', 'close sure Really? false', 'close sure Sure? false'
    ])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('on a slow connection, a surface comes in at its full size', async () => {
    const { page, complaints } = await openPage(url('/'))
    await page.route('**/_nuxt/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 150))
      await route.continue()
    })
    await page.evaluate(() => {
      const sizes: string[] = []
      Object.assign(window, { sizes })
      const look = () => {
        const box = document.querySelector('.adaptive')?.getBoundingClientRect()
        const size = box ? `${box.width}x${box.height}` : 'nothing'
        if (size !== sizes.at(-1)) sizes.push(size)
        requestAnimationFrame(look)
      }
      look()
    })
    await page.click('#one')
    await page.waitForSelector('.adaptive form')
    await page.waitForTimeout(100)
    const sizes = await page.evaluate(() => (window as { sizes?: string[] }).sizes)
    expect(sizes).toEqual(['nothing', expect.stringMatching(/^\d/)])
    expect(complaints).toEqual([])
    await page.close()
  })

  it('sends no closed surface in the HTML', async () => {
    const html = await $fetch<string>('/')
    expect(html).toContain('id="ask"')
    expect(html).not.toContain('class="confirm"')
  })

  it('sends the links of a closed kept surface, and opens it with the same nodes', async () => {
    expect(await $fetch<string>('/server')).toMatch(/<div class="adaptive"[^>]*style="display:none;"[^>]*>.*?<nav[^>]*>.*?<a href="\/shoes"/)
    const { page, complaints } = await openPage(url('/server'))
    const link = await page.$('nav a')
    expect(await link?.isVisible()).toBe(false)
    await page.click('#menu')
    await link?.waitForElementState('visible')
    expect(await page.locator('nav a').count()).toBe(2)
    expect(complaints).toEqual([])
    await page.close()
  })

  it('sends a surface that its model holds open, and it closes in the browser', async () => {
    expect(await $fetch<string>('/server?banner=1')).toMatch(/<div class="modal"[^>]*data-name="modal"[^>]*>.*?Sale 1/)
    const { page, complaints } = await openPage(url('/server?banner=1'))
    await page.click('.modal .no')
    await page.waitForSelector('.modal', { state: 'detached' })
    expect(complaints).toEqual([])
    await page.close()
  })

  it('has nothing of the tab for DevTools', async () => {
    const { page } = await openPage(url('/'))
    expect(await page.evaluate(() => '_hoverboard' in ((window as { useNuxtApp?: () => object }).useNuxtApp?.() ?? {}))).toBe(false)
    expect((await page.request.get(url('/__vue-hoverboard/index.html'))).status()).toBe(404)
    await page.close()
  })

  it('open() on the server settles with the reason `ssr`', async () => {
    expect(await $fetch<string>('/server')).toMatch(/<output[^>]*>ssr</)
  })

  it('keeps requests apart that run at the same time', async () => {
    const ids = [1, 2, 3, 4, 5]
    const pages = await Promise.all(ids.map((id) => $fetch<string>(`/server?banner=${id}`)))
    expect(pages.map((html) => /<i[^>]*>(.*?)<\/i>/.exec(html)?.[1])).toEqual(ids.map((id) => `Sale ${id}`))
  })

  it('leaves a surface to the browser when its presentation depends on the width', async () => {
    expect(await $fetch<string>('/server?width=1')).not.toContain('Wide')
    const { page, complaints } = await openPage(url('/server?width=1'))
    expect(await page.textContent('.modal h2')).toBe('Wide')
    expect(complaints).toEqual([])
    await page.close()
  })
})
