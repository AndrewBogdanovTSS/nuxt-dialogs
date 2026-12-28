/** Where the focus goes back to when a surface closes. Only remembers it: a presentation moves the focus. */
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

/** The button or the link that somebody clicked last. Null when the last click was on something else. */
let clicked: Element | null = null

/**
 * Safari, and Firefox on a Mac, do not give the focus to a button that is clicked. Other browsers do that with
 * `mousedown`, so this listens to the same event. Gives the function that ends it.
 */
export const watchClicks = (): (() => void) => {
  const remember = ({ target }: Event) => {
    clicked = target instanceof Element ? target.closest('button, a[href], input, summary') : null
  }
  window.addEventListener('mousedown', remember, true)
  return () => window.removeEventListener('mousedown', remember, true)
}

/** The element with the focus, or the clicked one that it would be on. Null when there is none, as on the server. */
export const focused = (): Element | null => {
  if (typeof document === 'undefined') return null
  const active = document.activeElement
  // Without the focus it is on `body`, or on something that can have it and is around the button
  if (clicked && active?.contains(clicked)) return clicked
  return active === document.body ? null : active
}

/** `element` is what `focused()` gave before the surface opened. */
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
