/** What the presentations at an element share. Each function belongs in the `setup` of a presentation. */
import type { Ref } from 'vue'

type Root = Readonly<Ref<HTMLElement | null>>

/** Shows a popover at the anchor of its surface, above everything else. Its CSS says on which side. */
export const usePopover = (root: Root) => {
  const { open, anchor } = useSurfaceContext()
  watch([root, open], async ([element, isOpen]) => {
    if (!element || !isOpen) return
    // A kept surface is hidden until the page has rendered, and nothing in it can get the focus
    await nextTick()
    if (!open.value) return
    // It stays a popover for the leave transition, and a kept one also after that
    if (element.matches(':popover-open')) element.hidePopover()
    element.showPopover({ source: anchor.value instanceof HTMLElement ? anchor.value : undefined })
  }, { flush: 'post', immediate: true })
}

/** Dismisses the surface with Escape and with a click outside. A click on the anchor is left to the page. */
export const useClickAway = (root: Root, dismiss: () => void) => {
  const { open, isTop, anchor } = useSurfaceContext()
  onMounted(() => watch(open, (isOpen, _wasOpen, onCleanup) => {
    if (!isOpen) return
    const listening = new AbortController()
    onCleanup(() => listening.abort())
    document.addEventListener('pointerdown', ({ target }) => {
      const isInside = target instanceof Node && (root.value?.contains(target) || anchor.value?.contains(target))
      if (isTop.value && !isInside) dismiss()
    }, listening)
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !isTop.value) return
      // Otherwise the browser would also close a modal around it
      event.preventDefault()
      dismiss()
    }, listening)
  }, { immediate: true }))
}

/** Gives the focus back on closing, but only when it is still inside. */
export const useFocusReturn = (root: Root) => {
  const { open, opener } = useSurfaceContext()
  watch(open, (isOpen) => {
    if (!isOpen && root.value?.contains(document.activeElement) && opener.value instanceof HTMLElement) opener.value.focus()
  }, { flush: 'post' })
}
