/** Which surface an element belongs to. */
import type { SurfaceEntry } from './stack'
import type { SurfaceContent } from './types'

type Entry = SurfaceEntry<SurfaceContent>

/** The surface of each root element, as long as that is in the page: also while it leaves. */
const surfaces = new WeakMap<Element, Entry>()

/** The host calls it with the root of a surface. */
export const setRoot = (entry: Entry, root: Element): void => {
  surfaces.set(root, entry)
}

/** The innermost surface around the element, open or leaving. */
export const surfaceAround = (element: Element | null): Entry | undefined =>
  element ? surfaces.get(element) ?? surfaceAround(element.parentElement) : undefined
