/** Which surfaces close when the app goes to another path (DEC-0006). */
import type { App } from 'vue'
import { currentSurfaces } from './app'
import type { AppSurfaces } from './app'
import type { BackButton } from './back'
import type { DismissReason } from './stack'

/** What a route of Vue Router has, and one of a Nuxt app without pages too. */
export interface NavigationRoute {
  readonly path: string
  /** The first target, when a redirect led here. */
  readonly redirectedFrom?: NavigationRoute
}

/** What this needs of a router. That of Vue Router has it, and the one of a Nuxt app without pages. */
export interface HoverboardRouter {
  beforeEach(guard: (to: NavigationRoute, from: NavigationRoute) => void | Promise<void>): () => void
  afterEach(hook: (to: NavigationRoute, from: NavigationRoute, failure?: unknown) => void): () => void
  isReady(): Promise<unknown>
  /** That of Vue Router. It hears nothing of the history while this is false. */
  listening?: boolean
}

type Entries = AppSurfaces['stack']['value']

interface Departure {
  /** The first target. It is the same object after each redirect. */
  readonly target: NavigationRoute
  readonly path: string
  readonly entries: Entries
}

const departures = new WeakMap<AppSurfaces, Departure>()

const targetOf = (to: NavigationRoute): NavigationRoute => to.redirectedFrom ?? to

/** `/shop/` is the same page as `/shop`. Static hosts add the slash, and Vue Router takes it away with the next query. */
const withoutSlash = (path: string): string => path.replace(/\/$/, '')

/** From the top to the bottom, so that a surface closes before the one that holds its anchor. */
const dismiss = (entries: Entries, reason: DismissReason): void => {
  for (const entry of [...entries].reverse()) entry.dismiss(reason)
}

/** Remembers what is open when a navigation begins. It is called again for a redirect. */
const begin = (surfaces: AppSurfaces, to: NavigationRoute, from: NavigationRoute): void => {
  const target = targetOf(to)
  if (departures.get(surfaces)?.target === target) return
  // The path and not the route: the router of an app without pages changes its route in place
  departures.set(surfaces, { target, path: from.path, entries: surfaces.stack.value })
}

/** Closes what was open when this navigation began. Not for one that was refused. */
const end = ({ path, entries }: Departure, to: NavigationRoute): void => {
  if (withoutSlash(to.path) === withoutSlash(path)) return
  dismiss(entries.filter(({ content }) => content.closeOnNavigation !== false), 'navigation')
}

/**
 * Lets the navigations of a router close the surfaces of an app, from the call of the result on. The one that
 * brings the first page closes nothing, because there was no page before.
 */
export const followRouter = (app: App, surfaces: AppSurfaces, router: HoverboardRouter, back: BackButton) => {
  app.onUnmount(router.beforeEach((to, from) => {
    begin(surfaces, to, from)
    return back(true)
  }))
  const follow = () => {
    app.onUnmount(router.afterEach((to, _from, failure) => {
      const departure = departures.get(surfaces)
      // Another navigation has overtaken this one
      if (departure?.target !== targetOf(to)) return
      if (!failure) end(departure, to)
      void back(false)
    }))
    void back(false)
  }
  // When the first page has failed, the next one still ends a navigation
  return () => void router.isReady().then(follow, follow)
}

/**
 * Says that a navigation begins, before the guard of `createHoverboard` does. For an app whose own guard comes
 * first and opens a surface: that one is not among those that close then.
 */
export const beginNavigation = (to: NavigationRoute, from: NavigationRoute): void => begin(currentSurfaces(), to, from)

/**
 * Says whether the page before is still there although the address is new. A `<SurfaceHost>` on it does not
 * touch its model then: that would often write the old query to the new address.
 */
export const setLeaving = (isLeaving: boolean): void => {
  currentSurfaces().isLeaving.value = isLeaving
}

/** Leaves nothing open: the error page of Nuxt has taken the place of the app. */
export const dismissAll = (reason: DismissReason): void => dismiss(currentSurfaces().stack.value, reason)
