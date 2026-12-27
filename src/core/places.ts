/** Which host renders which dialog. Every open dialog has one host, and keeps it until it closes. */
import type { DialogEntry } from './stack'
import type { Dialog, DialogContent } from './types'

type Entry = DialogEntry<DialogContent>

/** A `<DialogHost>`. It renders the dialog that it names, and the automatic host renders the others. */
export interface Place {
  readonly dialog: Dialog
}

export interface Places {
  readonly add: (place: Place) => void
  readonly remove: (place: Place) => void
  /** The dialogs that belong to this place, or to the automatic host when none is given. */
  readonly take: (entries: readonly Entry[], place?: Place) => readonly Entry[]
}

const AUTOMATIC = 'automatic'

export const createPlaces = (): Places => {
  let places: readonly Place[] = []
  const hosts = new WeakMap<Entry, Place | typeof AUTOMATIC>()

  const remove: Places['remove'] = (place) => {
    places = places.filter((other) => other !== place)
  }

  return {
    remove,
    add: (place) => {
      places = [...places, place]
    },
    take: (entries, place) => entries.filter((entry) => {
      const host = place ?? AUTOMATIC
      // The first host that could render the dialog gets it. Until there is one, the dialog waits.
      if (!hosts.has(entry)) {
        const last = places.filter(({ dialog }) => dialog === entry.content.dialog).at(-1) ?? AUTOMATIC
        if (last === host) hosts.set(entry, host)
      }
      return hosts.get(entry) === host
    })
  }
}
