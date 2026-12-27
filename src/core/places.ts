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
  /** The place shows one dialog at a time, because it keeps that one mounted (DEC-0006). */
  readonly hasOneInstance: boolean
}

export interface Places {
  readonly add: (place: Place) => void
  readonly remove: (place: Place) => void
  /** The dialogs that belong to this place or into this dialog, or to the automatic host when none is given. */
  readonly take: (entries: readonly Entry[], host?: Place | Entry) => readonly Entry[]
  /** The open dialogs that have to go before this dialog can open again. */
  readonly inTheWay: (entries: readonly Entry[], dialog?: Dialog) => readonly Entry[]
}

const AUTOMATIC = 'automatic'

export const createPlaces = (): Places => {
  let places: readonly Place[] = []
  const hosts = new WeakMap<Entry, Place | Entry | typeof AUTOMATIC>()

  const named = (dialog?: Dialog) => places.filter((place) => place.dialog === dialog).at(-1)

  const remove: Places['remove'] = (place) => {
    places = places.filter((other) => other !== place)
  }

  const take = (entries: readonly Entry[], host: Place | Entry | typeof AUTOMATIC = AUTOMATIC) => entries.filter((entry) => {
    // The first host that could render the dialog gets it. Until there is one, the dialog waits.
    if (!hosts.has(entry) && (named(entry.content.dialog) ?? entry.parent ?? AUTOMATIC) === host) hosts.set(entry, host)
    return hosts.get(entry) === host
  })

  return {
    remove,
    add: (place) => {
      places = [...places, place]
    },
    take,
    inTheWay: (entries, dialog) => {
      const place = named(dialog)
      return place?.hasOneInstance ? take(entries, place) : []
    }
  }
}
