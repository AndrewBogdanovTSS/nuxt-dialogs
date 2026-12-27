<script setup lang="ts">
/** What each modal here is made of: the element of the browser, which holds the focus and knows Escape. */
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useDialogContext()
const dialog = useTemplateRef('dialog')

const show = (element: HTMLDialogElement) => {
  element.removeAttribute('open')
  element.showModal()
}

/** Gives the page back at once, and stays visible for the leave transition. */
const leave = (element: HTMLDialogElement) => {
  const hadFocus = element.contains(document.activeElement)
  element.close()
  element.setAttribute('open', '')
  if (hadFocus && opener.value instanceof HTMLElement) opener.value.focus()
}

watch([dialog, open], async ([element, isOpen], [, wasOpen]) => {
  if (!element) return
  if (!isOpen) {
    if (wasOpen) leave(element)
    return
  }
  // A kept dialog is hidden until the page has rendered, and nothing in it can get the focus
  await nextTick()
  if (open.value) show(element)
}, { flush: 'post', immediate: true })

const onCancel = (event: Event) => {
  // A file input in the content has such an event too
  if (event.target !== dialog.value) return
  event.preventDefault()
  emit('dismiss')
}

/** A `<form method="dialog">` in the content closes the element without the event `cancel`. */
const onClose = () => {
  if (open.value && !dialog.value?.open) emit('dismiss')
}
</script>

<template>
  <!-- `closedby` lets a click outside cancel it, in browsers that know the attribute -->
  <dialog ref="dialog" closedby="any" class="fixed z-10 overflow-y-auto bg-white text-slate-900 shadow-xl" @cancel="onCancel" @close="onClose">
    <slot />
  </dialog>
</template>

<style>
.dialog-enter-active, .dialog-leave-active { transition: opacity 200ms, translate 200ms; }
.dialog-enter-from, .dialog-leave-to { opacity: 0; translate: var(--dialog-from, 0 1rem); }
dialog::backdrop { background: rgb(15 23 42 / 40%); }
html:has(dialog:modal) { overflow: hidden; }
@media (prefers-reduced-motion: reduce) {
  .dialog-enter-active, .dialog-leave-active { transition-duration: 1ms; }
}
</style>
