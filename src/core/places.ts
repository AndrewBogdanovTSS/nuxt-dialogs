/** Which host renders which dialog. Every open dialog has one host, and keeps it until it closes. */
import type { DialogEntry } from './stack'
import type { Dialog, DialogContent } from './types'

type Entry = DialogEntry<DialogContent>

/**
 * A `<DialogHost>`. It renders the dialog that it names. Any other dialog renders inside the one that
 * holds its anchor, or in the automatic host.
 */
export interface Place {
  readonly dialog: Dialog
}

export interface Places {
  readonly add: (place: Place) => void
  readonly remove: (place: Place) => void
  /** The dialogs that belong to this place or into this dialog, or to the automatic host when none is given. */
  readonly take: (entries: readonly Entry[], host?: Place | Entry) => readonly Entry[]
}

const AUTOMATIC = 'automatic'

export const createPlaces = (): Places => {
  let places: readonly Place[] = []
  const hosts = new WeakMap<Entry, Place | Entry | typeof AUTOMATIC>()

  const remove: Places['remove'] = (place) => {
    places = places.filter((other) => other !== place)
  }

  return {
    remove,
    add: (place) => {
      places = [...places, place]
    },
    take: (entries, host: Place | Entry | typeof AUTOMATIC = AUTOMATIC) => entries.filter((entry) => {
      // The first host that could render the dialog gets it. Until there is one, the dialog waits.
      if (!hosts.has(entry)) {
        const named = places.filter(({ dialog }) => dialog === entry.content.dialog).at(-1)
        if ((named ?? entry.parent ?? AUTOMATIC) === host) hosts.set(entry, host)
      }
      return hosts.get(entry) === host
    })
  }
}
