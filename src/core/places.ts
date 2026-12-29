/** Which host renders which surface. Every open surface has one host, and keeps it until it closes. */
import type { SurfaceEntry, SurfaceResult } from './stack'
import type { Surface, SurfaceContent } from './types'

type Entry = SurfaceEntry<SurfaceContent>

/**
 * A `<SurfaceHost>`. It renders the surface that it names. Any other surface renders inside the one that
 * holds its anchor, or in the automatic host.
 */
export interface Place {
  readonly surface: Surface
  /** The place shows one surface at a time: it keeps that one mounted, or has a model (DEC-0006). */
  readonly hasOneInstance: boolean
  /** For the props that `open()` does not get. */
  readonly props?: object
  /** The same for the window around the surface. */
  readonly presentationProps?: object
  /** A surface of this place has closed. */
  readonly onResult?: (result: SurfaceResult) => void
}

export interface Places {
  readonly add: (place: Place) => void
  readonly remove: (place: Place) => void
  /** The place that would render this surface if it opened now. */
  readonly named: (surface?: Surface) => Place | undefined
  /** The surfaces that belong to this place or into this surface, or to the automatic host when none is given. */
  readonly take: (entries: readonly Entry[], host?: Place | Entry) => readonly Entry[]
  /** This place opened the surface itself. */
  readonly claim: (entry: Entry, place: Place) => void
  /** Tells the place of a surface how that ended. */
  readonly tell: (entry: Entry, result: SurfaceResult) => void
  /** The open surfaces that have to go before this surface can open again. */
  readonly inTheWay: (entries: readonly Entry[], surface?: Surface) => readonly Entry[]
}

const AUTOMATIC = 'automatic'

export const createPlaces = (): Places => {
  let places: readonly Place[] = []
  const hosts = new WeakMap<Entry, Place | Entry | typeof AUTOMATIC>()

  const named = (surface?: Surface) => places.filter((place) => place.surface === surface).at(-1)

  const remove: Places['remove'] = (place) => {
    places = places.filter((other) => other !== place)
  }

  const take = (entries: readonly Entry[], host: Place | Entry | typeof AUTOMATIC = AUTOMATIC) => entries.filter((entry) => {
    // The first host that could render the surface gets it. Until there is one, the surface waits.
    if (!hosts.has(entry) && (named(entry.content.surface) ?? entry.parent ?? AUTOMATIC) === host) hosts.set(entry, host)
    return hosts.get(entry) === host
  })

  return {
    remove,
    named,
    add: (place) => {
      places = [...places, place]
    },
    take,
    claim: (entry, place) => {
      hosts.set(entry, place)
    },
    tell: (entry, result) => {
      const host = hosts.get(entry) ?? named(entry.content.surface)
      if (typeof host === 'object' && 'onResult' in host) host.onResult?.(result)
    },
    inTheWay: (entries, surface) => {
      const place = named(surface)
      return place?.hasOneInstance ? take(entries, place) : []
    }
  }
}
