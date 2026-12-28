/** Lets the Back button of the browser close a surface. The address stays the same (DEC-0010). */
import { watch } from 'vue'
import type { App } from 'vue'
import { isBrowser } from './app'
import type { AppSurfaces } from './app'
import type { HoverboardRouter } from './navigation'

/** The entries of the history that belong to surfaces, up to the one that the user is on. `history.state` has the number. */
const depth = (): number => history.state?.hoverboard ?? 0
const withDepth = (hoverboard: number) => ({ ...history.state, hoverboard })

/**
 * The browser takes a step within a few milliseconds, or never when it no longer has the entry. This is long, because a step
 * that comes after a navigation has gone on would undo it.
 */
const PATIENCE = 3000

/**
 * Says whether a navigation is on its way. It has to wait until our entries are gone, or they would stay between the two
 * pages. When it has ended, or nothing came of it, the surfaces that are still open get theirs again.
 */
export type BackButton = (isLeaving: boolean) => Promise<void> | undefined

/** Keeps as many entries in the history as there are open surfaces that ask for one. */
export const followBack = (app: App, { stack }: AppSurfaces, router?: HoverboardRouter): BackButton => {
  const marked = () => stack.value.filter(({ content }) => content.closeOnBack)
  let isLeaving = false
  /** The depth before the last step, and the address of our entries. */
  let place = 0
  let address: string
  /** How the browser scrolled before the first entry. After a reload nobody knows. */
  let scrolling: ScrollRestoration | undefined
  let arrive: (() => void) | undefined
  let running: Promise<void> | undefined

  const wanted = () => isLeaving ? 0 : marked().length

  /**
   * For Vue Router, a step between our entries would be a navigation to the page that it is on: with the guards of the
   * app, and a jump to the hash. So it does not listen while the user is on one of them.
   */
  const arriveAt = (depthNow = depth()) => {
    place = depthNow
    if (router) router.listening = !place
  }

  const run = async () => {
    // What closes and opens in one go needs no step. And after a step of the user, Safari scrolls only now.
    await new Promise((resolve) => setTimeout(resolve))
    while (depth() !== wanted()) {
      const from = depth()
      if (from < wanted()) {
        if (!from) {
          address = location.href
          // On the way back the browser would scroll to where the user was when the surface opened
          scrolling = history.scrollRestoration
          history.scrollRestoration = 'manual'
        }
        history.pushState(withDepth(from + 1), '')
      }
      else {
        // Also when the user has gone forward to an entry of a closed surface: the router listens there
        arriveAt(from)
        await new Promise<void>((resolve) => {
          arrive = resolve
          history.go(wanted() - from)
          setTimeout(resolve, PATIENCE)
        })
        arrive = undefined
        if (depth() === from) history.replaceState(withDepth(wanted()), '')
      }
      arriveAt()
    }
    if (!place && scrolling) history.scrollRestoration = scrolling
  }
  const settle = () => running ??= run().finally(() => {
    running = undefined
  })

  const onStep = ({ state }: PopStateEvent) => {
    // Safari scrolls after this event
    if (arrive) return void setTimeout(arrive)
    if (!place && !depth()) return
    arriveAt()
    if (!place && location.href !== address) {
      // Over several entries at once, to another page. The router did not listen, so it has to hear that again.
      if (router) window.dispatchEvent(new PopStateEvent('popstate', { state }))
      return
    }
    // What is above it goes too: the user cannot see it without the surface below
    const below = marked()[place]
    for (const entry of below ? stack.value.slice(stack.value.indexOf(below)).reverse() : []) {
      if (entry.content.closeOnBack || entry.mode !== 'detached') entry.dismiss('user')
    }
    void settle()
  }
  app.onUnmount(watch(() => marked().length, settle))
  if (isBrowser()) {
    window.addEventListener('popstate', onStep)
    app.onUnmount(() => window.removeEventListener('popstate', onStep))
  }

  return (leaving) => {
    isLeaving = leaving
    return running || depth() !== wanted() ? settle() : undefined
  }
}
