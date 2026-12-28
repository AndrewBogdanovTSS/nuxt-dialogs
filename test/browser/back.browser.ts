/** The Back button closes a surface that asks for it. The address stays, and nothing of it stays in the history. */
import { createApp, defineComponent, h, nextTick } from 'vue'
import type { App } from 'vue'
import { createRouter, createWebHistory, RouterView, useRoute } from 'vue-router'
import type { Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { server } from 'vite-plus/test/browser/context'
import { createHoverboard, defineSurface } from '../../src/index'
import type { SurfaceOptions } from '../../src/index'

const Box = defineComponent({
  props: { text: { type: String, default: 'box' } },
  emits: { resolve: (_answer: string) => true, dismiss: () => true },
  setup: (props) => () => h('section', props.text)
})
const box = defineSurface(Box, { closeOnBack: true })
const plain = defineSurface(Box)

const Page = defineComponent({
  setup() {
    const route = useRoute()
    return () => h('main', { style: 'height: 5000px' }, [route.fullPath, h('p', { id: 'far', style: 'margin-top: 3000px' })])
  }
})

/** Where the test runner has its page. */
const home = location.href
let app: App
let router: Router | undefined
let root: HTMLElement
/** What the guards of the app have heard. */
const heard: string[] = []

/** On a busy machine, what has closed is in the page a little longer. */
const rest = async () => {
  await new Promise((resolve) => setTimeout(resolve, 60))
  await vi.waitFor(() => expect(document.querySelector('[class*=surface-leave]')).toBeNull())
}
/** Does something that makes the browser take a step in the history, and waits for it. Firefox needs its time for that. */
const step = async (act: () => void) => {
  const arrival = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }))
  act()
  await arrival
  await rest()
}
const back = () => step(() => history.back())
const go = async (to: string) => {
  await router?.push(to)
  await rest()
}
const open = async (text = 'box', options?: SurfaceOptions) => {
  const answer = box.open({ text }, options)
  await rest()
  return { answer }
}
const shown = () => [...document.querySelectorAll('body > section')].map(({ textContent }) => textContent)
const address = () => location.pathname + location.search + location.hash

/** The user has come to `/a` from `/start`. Or the app starts anew, on the page where the user is. */
const start = async (withScroll = true, isAnew = false) => {
  const history = createWebHistory('/back/')
  if (!isAnew) history.replace('/start')
  router = createRouter({
    history, routes: [{ path: '/:path(.*)', component: Page }],
    ...withScroll && { scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash } : { top: 0 }) }
  })
  router.beforeEach((to, from) => void heard.push(`${from.path} ${to.path}`))
  app = createApp({ render: () => h(RouterView) }).use(router).use(createHoverboard({ router }))
  app.mount(root)
  await router.isReady()
  if (!isAnew) await go('/a')
  heard.length = 0
}

beforeEach(() => {
  root = document.createElement('div')
  document.body.append(root)
})
afterEach(async () => {
  if (history.state?.hoverboard) await step(() => box.close())
  plain.close()
  await rest()
  app.unmount()
  // Otherwise it would hear the history of the next test too
  router?.options.history.destroy()
  router = undefined
  root.remove()
  history.replaceState(null, '', home)
  history.scrollRestoration = 'auto'
  // Safari refuses more than 100 entries within ten seconds, and the router writes most of them
  if (server.browser === 'webkit') await new Promise((resolve) => setTimeout(resolve, 500))
})

describe('the Back button', () => {
  it('closes the surface with the reason `user`, and the router hears nothing', async () => {
    await start()
    const { answer } = await open()
    expect(shown()).toEqual(['box'])
    await back()
    expect(await answer).toEqual({ status: 'dismissed', reason: 'user' })
    expect([shown(), address(), heard]).toEqual([[], '/back/a', []])
    await back()
    expect(address()).toBe('/back/start')
  })

  it('leaves the page when no surface asks for it', async () => {
    await start()
    void plain.open()
    await back()
    expect([address(), plain.isOpen]).toEqual(['/back/start', false])
  })

  it('closes one surface at a time, from the top', async () => {
    await start()
    await open('one')
    await open('two')
    await back()
    expect(shown()).toEqual(['one'])
    await back()
    expect([shown(), address()]).toEqual([[], '/back/a'])
    await back()
    expect(address()).toBe('/back/start')
  })

  it('takes along what is open above it, but not what is outside of the order', async () => {
    await start()
    await open('form')
    void plain.open({ text: 'question' })
    void plain.open({ text: 'banner' }, { mode: 'detached' })
    await nextTick()
    await back()
    expect([shown(), address()]).toEqual([['banner'], '/back/a'])
  })

  it('goes to the page that the user chose, when that is several steps away', async () => {
    await start()
    await go('/b')
    await open()
    await step(() => history.go(-3))
    expect([shown(), address(), root.textContent, heard]).toEqual([[], '/back/start', '/start', ['/a /b', '/b /start']])
    await go('/c')
    await back()
    expect([address(), root.textContent]).toEqual(['/back/start', '/start'])
  })

  it('does not scroll the page to the hash of its address', async () => {
    await start()
    await go('/a#far')
    window.scrollTo(0, 500)
    await open()
    await back()
    expect([shown(), window.scrollY, address()]).toEqual([[], 500, '/back/a#far'])
  })
})

describe('nothing stays in the history', () => {
  const leavesAtOnce = async () => {
    await back()
    expect([shown(), address()]).toEqual([[], '/back/start'])
  }

  it('after the surface was closed in another way', async () => {
    await start()
    await open()
    await step(() => box.close())
    expect([address(), heard]).toEqual(['/back/a', []])
    await leavesAtOnce()
  })

  it('after another one took its place', async () => {
    await start()
    await open('one')
    await open('two', { mode: 'replace' })
    expect(shown()).toEqual(['two'])
    await back()
    expect([shown(), address()]).toEqual([[], '/back/a'])
    await leavesAtOnce()
  })

  it('after the lower one of two was closed', async () => {
    await start()
    const lower = defineSurface(Box, { closeOnBack: true })
    void lower.open({ text: 'one' })
    await open('two')
    await step(() => lower.close())
    expect(shown()).toEqual(['two'])
    await back()
    expect([shown(), address()]).toEqual([[], '/back/a'])
    await leavesAtOnce()
  })

  it('after an answer and a navigation right behind it', async () => {
    await start()
    const { answer } = await open()
    box.close()
    await answer
    await go('/b')
    expect(address()).toBe('/back/b')
    await back()
    expect([shown(), address()]).toEqual([[], '/back/a'])
    await leavesAtOnce()
  })

  it('when the browser takes its time for the step', async () => {
    const take = history.go.bind(history)
    const late = vi.spyOn(history, 'go').mockImplementation((delta) => void setTimeout(() => take(delta), 700))
    await start()
    await open()
    box.close()
    await go('/b')
    late.mockRestore()
    expect(address()).toBe('/back/b')
    await back()
    expect(address()).toBe('/back/a')
    await leavesAtOnce()
  })

  it('after a navigation that closes the surface', async () => {
    await start()
    const { answer } = await open()
    await go('/b')
    expect(await answer).toEqual({ status: 'dismissed', reason: 'navigation' })
    await back()
    expect(address()).toBe('/back/a')
    await leavesAtOnce()
  })

  it('after a reload and a step forward', async () => {
    await start()
    await open()
    await back()
    // What a reload does: the entries stay, and the app starts anew
    app.unmount()
    router?.options.history.destroy()
    await start(true, true)
    await step(() => history.forward())
    await vi.waitFor(() => expect(history.state?.hoverboard).toBeUndefined())
    await rest()
    expect([shown(), address()]).toEqual([[], '/back/a'])
    await leavesAtOnce()
  })

  it('after a step forward, which opens nothing', async () => {
    await start()
    await open()
    await back()
    await step(() => history.forward())
    // And back again by itself
    await vi.waitFor(() => expect(history.state?.hoverboard).toBeUndefined())
    await rest()
    expect([shown(), address()]).toEqual([[], '/back/a'])
    await leavesAtOnce()
  })
})

describe('a surface that stays open', () => {
  it('with a new query closes with the first step back, and the second one takes the query away', async () => {
    await start()
    await open()
    await go('/a?step=2')
    expect(shown()).toEqual(['box'])
    await back()
    expect([shown(), address()]).toEqual([[], '/back/a?step=2'])
    await back()
    expect(address()).toBe('/back/a')
  })

  it('on the next page closes there', async () => {
    await start()
    await open('box', { closeOnNavigation: false })
    await go('/b')
    expect(shown()).toEqual(['box'])
    await back()
    expect([shown(), address()]).toEqual([[], '/back/b'])
    await back()
    expect(address()).toBe('/back/a')
  })

  it('after a navigation that the app refused still closes with the Back button', async () => {
    await start()
    router?.beforeEach(({ path }) => path !== '/b')
    await open()
    await go('/b')
    expect([shown(), address()]).toEqual([['box'], '/back/a'])
    await back()
    expect([shown(), address()]).toEqual([[], '/back/a'])
  })

  it('after a navigation that another one overtook leaves nothing behind', async () => {
    await start()
    await open()
    void router?.push('/b')
    await go('/c')
    expect(address()).toBe('/back/c')
    await back()
    expect(address()).toBe('/back/a')
    await back()
    expect(address()).toBe('/back/start')
  })
})

it('keeps the place where the user has scrolled to while it was open, also when the browser takes care of that', async () => {
  await start(false)
  await open()
  window.scrollTo(0, 700)
  await rest()
  await step(() => box.close())
  expect(window.scrollY).toBe(700)
  expect(history.scrollRestoration).toBe('auto')
})

it('leaves the way in which the browser scrolls as it was, after a step back too', async () => {
  await start(false)
  await open()
  expect(history.scrollRestoration).toBe('manual')
  await back()
  expect(history.scrollRestoration).toBe('auto')
})

it('does not hold up a navigation forever when the browser has lost the entry', async () => {
  await start()
  await open()
  const lost = vi.spyOn(history, 'go').mockImplementation(() => {})
  vi.useFakeTimers()
  const arrival = router?.push('/b')
  await vi.advanceTimersByTimeAsync(4000)
  await arrival
  vi.useRealTimers()
  lost.mockRestore()
  expect([address(), history.state?.hoverboard]).toEqual(['/back/b', undefined])
})

it('works without a router', async () => {
  history.replaceState(null, '', '/back/alone')
  app = createApp({ render: () => h('main') }).use(createHoverboard())
  app.mount(root)
  await open()
  await back()
  expect([shown(), address()]).toEqual([[], '/back/alone'])
  await open()
  await step(() => box.close())
  expect(history.state?.hoverboard).toBeUndefined()
})
