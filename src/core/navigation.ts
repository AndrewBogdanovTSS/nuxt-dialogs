/** Which surfaces close when the app goes to another path (DEC-0006). Knows no router: the module calls this. */
import { currentSurfaces } from './app'
import type { AppSurfaces } from './app'
import type { DismissReason } from './stack'

/** What a route of Vue Router has, and one of a Nuxt app without pages too. */
export interface NavigationRoute {
  readonly path: string
  /** The first target, when a redirect led here. */
  readonly redirectedFrom?: NavigationRoute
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

/** From the top to the bottom, so that a surface closes before the one that holds its anchor. */
const dismiss = (entries: Entries, reason: DismissReason): void => {
  for (const entry of [...entries].reverse()) entry.dismiss(reason)
}

/**
 * Remembers what is open when a navigation begins. The module calls it before every middleware of the app,
 * so that a surface that one of them opens is not among those that close. It is called again for a redirect.
 */
export const beginNavigation = (to: NavigationRoute, from: NavigationRoute): void => {
  const surfaces = currentSurfaces()
  const target = targetOf(to)
  if (departures.get(surfaces)?.target === target) return
  // The path and not the route: the router of an app without pages changes its route in place
  departures.set(surfaces, { target, path: from.path, entries: surfaces.stack.value })
}

/** Closes what was open when this navigation began. Not for one that was refused or overtaken. */
export const endNavigation = (to: NavigationRoute): void => {
  const surfaces = currentSurfaces()
  const departure = departures.get(surfaces)
  if (departure?.target !== targetOf(to)) return
  if (to.path === departure.path) return
  dismiss(departure.entries.filter(({ content }) => content.closeOnNavigation !== false), 'navigation')
}

/**
 * Says whether the page before is still there although the address is new. A `<SurfaceHost>` on it does not
 * touch its model then: that would often write the old query to the new address.
 */
export const setLeaving = (isLeaving: boolean): void => {
  currentSurfaces().isLeaving.value = isLeaving
}

/** Leaves nothing open: the error page of Nuxt has taken the place of the app. */
export const dismissAll = (reason: DismissReason): void => dismiss(currentSurfaces().stack.value, reason)
