/** Where the focus was when a dialog opened. Only remembers it: a presentation moves the focus. */

/** A dialog of the stack. Only its identity counts here. */
type Entry = object

const openers = new WeakMap<Entry, Element>()
/** The dialog of each root element, as long as that is in the page: also while it leaves. */
const dialogs = new WeakMap<Element, Entry>()

/** The host calls it with the root of a dialog. */
export const setRoot = (entry: Entry, root: Element): void => {
  dialogs.set(root, entry)
}

const dialogAround = (element: Element | null): Entry | undefined =>
  element ? dialogs.get(element) ?? dialogAround(element.parentElement) : undefined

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
