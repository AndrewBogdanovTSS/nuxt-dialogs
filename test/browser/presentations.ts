/**
 * Two presentations that hold the focus, one with the element of the browser and one with `reka-ui`. Each
 * is a modal over the page, and a menu when the dialog has an anchor. The package does not ship them.
 */
import { DialogContent, DialogRoot, DialogTitle, PopoverAnchor, PopoverContent, PopoverRoot } from 'reka-ui'
import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { useSurfaceContext } from '../../src/runtime'

const focus = (element: Element | null) => {
  if (element instanceof HTMLElement) element.focus()
}

export const Native = defineComponent({
  emits: ['dismiss'],
  setup(_, { emit, slots }) {
    const { open, isTop, opener, anchor } = useSurfaceContext()
    const dialog = shallowRef<HTMLDialogElement>()

    const show = (element: HTMLDialogElement) => {
      element.removeAttribute('open')
      if (anchor.value) element.show()
      else element.showModal()
    }

    /** Gives the page back at once, and stays visible for the leave transition. */
    const leave = (element: HTMLDialogElement) => {
      const hadFocus = element.contains(document.activeElement)
      element.close()
      element.setAttribute('open', '')
      if (hadFocus) focus(opener.value)
    }

    watch([dialog, open], async ([element, isOpen], [, wasOpen]) => {
      if (!element) return
      if (!isOpen) {
        if (wasOpen) leave(element)
        return
      }
      // A kept dialog has \`display: none\` until the page has rendered, and nothing in it can get the focus
      await nextTick()
      if (open.value) show(element)
    }, { flush: 'post', immediate: true })

    // The browser gives Escape to a modal, but not to a menu
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !anchor.value || !isTop.value) return
      event.preventDefault()
      emit('dismiss')
    }
    onMounted(() => document.addEventListener('keydown', onKeydown))
    onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

    return () => h('dialog', {
      ref: dialog,
      onCancel: (event: Event) => {
        if (event.target !== dialog.value) return
        event.preventDefault()
        emit('dismiss')
      },
      // A `<form method="dialog">` in the content closes it without the event `cancel`
      onClose: () => {
        if (open.value && !dialog.value?.open) emit('dismiss')
      }
    }, slots.default?.())
  }
})

export const Reka = defineComponent({
  emits: ['dismiss'],
  setup(_, { emit, slots }) {
    const { open, opener, anchor } = useSurfaceContext()
    const root = shallowRef<HTMLElement>()
    const state = () => ({
      open: open.value,
      'onUpdate:open': (isOpen: boolean) => {
        if (!isOpen) emit('dismiss')
      }
    })

    // `reka-ui` knows only the element that had the focus, and that is gone after `replace`
    watch(open, (isOpen) => {
      if (!isOpen && root.value?.contains(document.activeElement)) focus(opener.value)
    }, { flush: 'post' })

    return () => h('div', { ref: root }, anchor.value
      ? h(PopoverRoot, state(), () => [
          h(PopoverAnchor, { reference: anchor.value ?? undefined }),
          h(PopoverContent, { forceMount: true }, () => slots.default?.())
        ])
      : h(DialogRoot, state(), () => h(DialogContent, { forceMount: true, 'aria-describedby': undefined }, () => [
          h(DialogTitle, () => 'Dialog'), slots.default?.()
        ])))
  }
})
