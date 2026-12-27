/** Where the focus was when a surface opened. Only remembers it: a presentation moves the focus. */
import { surfaceAround } from './roots'

/** A surface of the stack. Only its identity counts here. */
type Entry = object

interface Opener {
  readonly element: Element | null
  /** The surface that the element belongs to. */
  readonly around: Entry | undefined
  readonly isOpen: (entry: Entry) => boolean
}

const openers = new WeakMap<Entry, Opener>()

/** The element with the focus, or null when there is none, as on the server. */
export const focused = (): Element | null => {
  if (typeof document === 'undefined') return null
  return document.activeElement === document.body ? null : document.activeElement
}

/** `element` had the focus before the surface opened. */
export const setOpener = (entry: Entry, element: Element | null, isOpen: Opener['isOpen']): void => {
  openers.set(entry, { element, around: surfaceAround(element), isOpen })
}

/**
 * Null when nothing had the focus, or when the element has left the page. When it belongs to a surface
 * that is no longer open, such as one that was replaced or one below that closed first, it is gone or will
 * soon be. So the opener of that surface counts then.
 */
export const openerOf = (entry: Entry): Element | null => {
  const { element, around, isOpen } = openers.get(entry) ?? {}
  if (around && !isOpen?.(around)) return openerOf(around)
  return element?.isConnected ? element : null
}
