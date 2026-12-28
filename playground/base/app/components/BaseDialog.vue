<script setup lang="ts">
/** What each modal and panel here is made of: the element of the browser, which holds the focus and knows Escape. */
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useSurfaceContext()
const dialog = useTemplateRef('dialog')
/** In the HTML of the server it is visible, but not modal yet. */
const openAtFirst = open.value

const show = (element: HTMLDialogElement) => {
  element.removeAttribute('open')
  // After that and before `showModal()`: reading it lays out the page. Without that, Safari loses the focus.
  const { clientWidth, style } = document.documentElement
  // The scrollbar goes while a modal is open. The page keeps its place, so that nothing jumps.
  if (!document.querySelector('dialog:modal')) style.setProperty('--scrollbar', `${innerWidth - clientWidth}px`)
  element.showModal()
}

/** Gives the page back at once, and stays visible for the leave transition. */
const leave = (element: HTMLDialogElement) => {
  // On `body` it is somewhere in the browser itself, such as the address bar: the page behind a modal cannot have it
  const hadFocus = element.contains(document.activeElement) || document.activeElement === document.body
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
  <dialog
    ref="dialog" :open="openAtFirst" :aria-label="title" closedby="any"
    class="fixed z-10 overflow-y-auto bg-white text-neutral-700 shadow-xl dark:bg-neutral-900 dark:text-neutral-300 dark:ring-1 dark:ring-white/10" @cancel="onCancel" @close="onClose"
  >
    <slot />
  </dialog>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: var(--surface-from, 0 1rem); }
dialog { --dim: rgb(10 10 10 / 40%); }
dialog::backdrop { background-color: var(--dim); transition: background-color 300ms ease-out; }
@starting-style {
  dialog::backdrop { background-color: transparent; }
}
/* The backdrop goes at once when the element closes. Its color stays as a shadow, which fades with the dialog. */
dialog.surface-leave-active { box-shadow: 0 0 0 100vmax var(--dim); }
/* The page behind does not scroll */
:global(html:has(dialog:modal)) { overflow: hidden; padding-right: var(--scrollbar, 0); }
@media (prefers-reduced-motion: reduce) {
  .surface-enter-active, .surface-leave-active, dialog::backdrop { transition-duration: 1ms; }
}
</style>
