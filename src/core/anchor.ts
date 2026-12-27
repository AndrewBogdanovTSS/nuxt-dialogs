/** The element that a surface stands at (DEC-0005). The package hands it on and computes no position. */
import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'

/** What an event gives as its target fits too. */
export type Anchor = MaybeRefOrGetter<EventTarget | null | undefined>

const anchors = new WeakMap<object, Element>()

/** Null when there is no such element in the page. */
export const readAnchor = (anchor: Anchor): Element | null => {
  const element = toValue(anchor)
  if (!element) return null
  return element instanceof Element && element.isConnected ? element : null
}

/** Remembers the anchor of an open surface, and calls `onGone` when it leaves the page before the surface closes. */
export const setAnchor = (entry: { result: Promise<unknown> }, anchor: Element, onGone: () => void): void => {
  anchors.set(entry, anchor)
  const observer = new MutationObserver(() => {
    if (!anchor.isConnected) onGone()
  })
  observer.observe(document, { childList: true, subtree: true })
  void entry.result.then(() => observer.disconnect())
}

export const anchorOf = (entry: object): Element | null => anchors.get(entry) ?? null
