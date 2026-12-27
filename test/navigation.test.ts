import { createApp, defineComponent } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { beginNavigation, createHoverboard, dismissAll, endNavigation, useSurfaces } from '../src/runtime'
import type { SurfaceOptions } from '../src/runtime'

const Note = defineComponent({ props: { text: String } })

/** An app that logs how its surfaces ended. */
const start = () => {
  const log: string[] = []
  const textOf = (content: { props: object }) => (content.props as { text: string }).text
  const app = createApp({}).use(createHoverboard({
    ssr: false,
    onClose: ({ content }, result) => log.push(`${textOf(content)} ${result.status === 'dismissed' ? result.reason : 'resolved'}`)
  }))
  const inApp = <T>(call: () => T): T => app.runWithContext(call)
  const { open, stack } = inApp(useSurfaces)
  return {
    log,
    open: (text: string, options?: SurfaceOptions) => void open(Note, { text }, options),
    begin: (...routes: Parameters<typeof beginNavigation>) => inApp(() => beginNavigation(...routes)),
    end: (route: Parameters<typeof endNavigation>[0]) => inApp(() => endNavigation(route)),
    leave: () => inApp(() => dismissAll('unmounted')),
    shown: () => stack.value.map(({ content }) => textOf(content))
  }
}

const home = { path: '/' }

describe('a navigation', () => {
  it('closes from the top to the bottom, and only when it has ended', () => {
    const { log, open, begin, end, shown } = start()
    for (const text of ['one', 'two']) open(text)
    open('banner', { mode: 'detached' })
    const there = { path: '/there' }
    begin(there, home)
    expect(shown()).toEqual(['one', 'two', 'banner'])
    end(there)
    expect(log).toEqual(['banner navigation', 'two navigation', 'one navigation'])
  })

  it('leaves open what opened after it began, and what stays', () => {
    const { log, open, begin, end, shown } = start()
    open('closes')
    open('stays', { closeOnNavigation: false })
    const there = { path: '/there' }
    begin(there, home)
    open('new')
    end(there)
    expect(shown()).toEqual(['stays', 'new'])
    expect(log).toEqual(['closes navigation'])
  })

  it('closes nothing when the path stays the same', () => {
    const { open, begin, end, shown } = start()
    open('one')
    const query = { path: '/' }
    begin(query, home)
    end(query)
    expect(shown()).toEqual(['one'])
  })

  it('began before its first redirect', () => {
    const { open, begin, end, shown } = start()
    open('old')
    const first = { path: '/moved' }
    begin(first, home)
    open('from the middleware')
    const last = { path: '/there', redirectedFrom: first }
    begin(last, home)
    end(last)
    expect(shown()).toEqual(['from the middleware'])
  })

  it('begins again when another one overtakes it', () => {
    const { open, begin, end, shown } = start()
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

  it('knows where it began, also when the router has changed that route by then', () => {
    const { open, begin, end, shown } = start()
    open('one')
    const route = { path: '/' }
    const there = { path: '/there' }
    begin(there, route)
    route.path = there.path
    end(there)
    expect(shown()).toEqual([])
  })

  it('concerns one app only', () => {
    const one = start()
    const other = start()
    one.open('one')
    other.open('other')
    const there = { path: '/there' }
    one.begin(there, home)
    one.end(there)
    expect([one.shown(), other.shown()]).toEqual([[], ['other']])
  })
})

describe('the error page', () => {
  it('leaves nothing open, not even what stays on a navigation', () => {
    const { log, open, leave } = start()
    open('one')
    open('stays', { closeOnNavigation: false })
    leave()
    expect(log).toEqual(['stays unmounted', 'one unmounted'])
  })
})
