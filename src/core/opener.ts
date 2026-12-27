/** Where the focus was when a dialog opened. Only remembers it: a presentation moves the focus. */
import { dialogAround } from './roots'

/** A dialog of the stack. Only its identity counts here. */
type Entry = object

const openers = new WeakMap<Entry, Element>()

/** The element with the focus, or null when there is none, as on the server. */
export const focused = (): Element | null => {
  if (typeof document === 'undefined') return null
  return document.activeElement === document.body ? null : document.activeElement
}

/**
 * `element` had the focus before the dialog opened. When it belongs to a dialog that is no longer open,
 * such as the one that this one replaced, it will soon be gone. So the opener of that dialog counts.
 */
export const setOpener = (entry: Entry, element: Element | null, isOpen: (other: Entry) => boolean): void => {
  const around = dialogAround(element)
  const opener = around && !isOpen(around) ? openers.get(around) : element
  if (opener) openers.set(entry, opener)
}

/** Null when nothing had the focus, or when the element has left the page. */
export const openerOf = (entry: Entry): Element | null => {
  const opener = openers.get(entry)
  return opener?.isConnected ? opener : null
}
