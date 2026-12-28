import { createApp, defineComponent } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { provideSurfaces } from '../src/core/app'
import { followRouter } from '../src/core/navigation'
import { beginNavigation, dismissAll } from '../src/index'
import type { HoverboardRouter, NavigationRoute, SurfaceOptions } from '../src/index'

const Note = defineComponent({ props: { text: String } })

const home = { path: '/' }

/** An app that logs how its surfaces ended, with a router whose steps the test takes. */
const start = async () => {
  const log: string[] = []
  const textOf = (content: { props: object }) => (content.props as { text: string }).text
  const app = createApp({})
  const surfaces = provideSurfaces(app, {
    onClose: ({ content }, result) => log.push(`${textOf(content)} ${result.status === 'dismissed' ? result.reason : 'resolved'}`)
  })
  const { open, stack } = surfaces
  const guards: Array<Parameters<HoverboardRouter['beforeEach']>[0]> = []
  const hooks: Array<Parameters<HoverboardRouter['afterEach']>[0]> = []
  const isReady = Promise.resolve()
  followRouter(app, surfaces, {
    beforeEach: (guard) => {
      guards.push(guard)
      return () => {}
    },
    afterEach: (hook) => {
      hooks.push(hook)
      return () => {}
    },
    isReady: () => isReady
  }, () => undefined)()
  await isReady
  return {
    log,
    open: (text: string, options?: SurfaceOptions) => void open(Note, { text }, options),
    /** The guard of an app that comes before the one of the package. */
    beginEarly: (to: NavigationRoute, from: NavigationRoute) => app.runWithContext(() => beginNavigation(to, from)),
    begin: (to: NavigationRoute, from: NavigationRoute) => guards.forEach((guard) => guard(to, from)),
    end: (to: NavigationRoute, failure?: Error) => hooks.forEach((hook) => hook(to, home, failure)),
    leave: () => app.runWithContext(() => dismissAll('unmounted')),
    shown: () => stack.value.map(({ content }) => textOf(content))
  }
}

describe('a navigation', () => {
  it('closes from the top to the bottom, and only when it has ended', async () => {
    const { log, open, begin, end, shown } = await start()
    for (const text of ['one', 'two']) open(text)
    open('banner', { mode: 'detached' })
    const there = { path: '/there' }
    begin(there, home)
    expect(shown()).toEqual(['one', 'two', 'banner'])
    end(there)
    expect(log).toEqual(['banner navigation', 'two navigation', 'one navigation'])
  })

  it('leaves open what opened after it began, and what stays', async () => {
    const { log, open, begin, end, shown } = await start()
    open('closes')
    open('stays', { closeOnNavigation: false })
    const there = { path: '/there' }
    begin(there, home)
    open('new')
    end(there)
    expect(shown()).toEqual(['stays', 'new'])
    expect(log).toEqual(['closes navigation'])
  })

  it('closes nothing when the path stays the same', async () => {
    const { open, begin, end, shown } = await start()
    open('one')
    const query = { path: '/' }
    begin(query, home)
    end(query)
    expect(shown()).toEqual(['one'])
  })

  it('began before its first redirect', async () => {
    const { open, begin, end, shown } = await start()
    open('old')
    const first = { path: '/moved' }
    begin(first, home)
    open('from the middleware')
    const last = { path: '/there', redirectedFrom: first }
    begin(last, home)
    end(last)
    expect(shown()).toEqual(['from the middleware'])
  })

  it('begins again when another one overtakes it', async () => {
    const { open, begin, end, shown } = await start()
    open('old')
    const slow = { path: '/slow' }
    begin(slow, home)
    open('meanwhile')
    const there = { path: '/there' }
    begin(there, home)
    end(slow)
    expect(shown()).toEqual(['old', 'meanwhile'])
    end(there)
    expect(shown()).toEqual([])
  })

  it('knows where it began, also when the router has changed that route by then', async () => {
    const { open, begin, end, shown } = await start()
    open('one')
    const route = { path: '/' }
    const there = { path: '/there' }
    begin(there, route)
    route.path = there.path
    end(there)
    expect(shown()).toEqual([])
  })

  it('closes nothing when it failed', async () => {
    const { open, begin, end, shown } = await start()
    open('one')
    const there = { path: '/there' }
    begin(there, home)
    end(there, new Error('refused'))
    expect(shown()).toEqual(['one'])
  })

  it('can begin before the guards of the app, and one of them opens a surface', async () => {
    const { open, beginEarly, begin, end, shown } = await start()
    open('old')
    const there = { path: '/there' }
    beginEarly(there, home)
    open('from a guard')
    begin(there, home)
    end(there)
    expect(shown()).toEqual(['from a guard'])
  })

  it('concerns one app only', async () => {
    const one = await start()
    const other = await start()
    one.open('one')
    other.open('other')
    const there = { path: '/there' }
    one.begin(there, home)
    one.end(there)
    expect([one.shown(), other.shown()]).toEqual([[], ['other']])
  })
})

describe('the error page', () => {
  it('leaves nothing open, not even what stays on a navigation', async () => {
    const { log, open, leave } = await start()
    open('one')
    open('stays', { closeOnNavigation: false })
    leave()
    expect(log).toEqual(['stays unmounted', 'one unmounted'])
  })
})
