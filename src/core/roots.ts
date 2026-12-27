/** Which dialog an element belongs to. */
import type { DialogEntry } from './stack'
import type { DialogContent } from './types'

type Entry = DialogEntry<DialogContent>

/** The dialog of each root element, as long as that is in the page: also while it leaves. */
const dialogs = new WeakMap<Element, Entry>()

/** The host calls it with the root of a dialog. */
export const setRoot = (entry: Entry, root: Element): void => {
  dialogs.set(root, entry)
}

/** The innermost dialog around the element, open or leaving. */
export const dialogAround = (element: Element | null): Entry | undefined =>
  element ? dialogs.get(element) ?? dialogAround(element.parentElement) : undefined
