/** Which host renders which dialog. Every open dialog has one host, and keeps it until it closes. */
import type { DialogEntry, DialogResult } from './stack'
import type { Dialog, DialogContent } from './types'

type Entry = DialogEntry<DialogContent>

/**
 * A `<DialogHost>`. It renders the dialog that it names. Any other dialog renders inside the one that
 * holds its anchor, or in the automatic host.
 */
export interface Place {
  readonly dialog: Dialog
  /** The place shows one dialog at a time: it keeps that one mounted, or has a model (DEC-0006). */
  readonly hasOneInstance: boolean
  /** For the props that `open()` does not get. */
  readonly props?: object
  /** A dialog of this place has closed. */
  readonly onResult?: (result: DialogResult) => void
}

export interface Places {
  readonly add: (place: Place) => void
  readonly remove: (place: Place) => void
  /** The place that would render this dialog if it opened now. */
  readonly named: (dialog?: Dialog) => Place | undefined
  /** The dialogs that belong to this place or into this dialog, or to the automatic host when none is given. */
  readonly take: (entries: readonly Entry[], host?: Place | Entry) => readonly Entry[]
  /** This place opened the dialog itself. */
  readonly claim: (entry: Entry, place: Place) => void
  /** Tells the place of a dialog how that ended. */
  readonly tell: (entry: Entry, result: DialogResult) => void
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
    named,
    add: (place) => {
      places = [...places, place]
    },
    take,
    claim: (entry, place) => {
      hosts.set(entry, place)
    },
    tell: (entry, result) => {
      const host = hosts.get(entry) ?? named(entry.content.dialog)
      if (typeof host === 'object' && 'onResult' in host) host.onResult?.(result)
    },
    inTheWay: (entries, dialog) => {
      const place = named(dialog)
      return place?.hasOneInstance ? take(entries, place) : []
    }
  }
}
