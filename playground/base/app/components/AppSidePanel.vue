<script setup lang="ts">
/** Stands beside the page, which stays usable: the focus moves in, and can leave. */
defineProps<{
  /** The name of the panel for a screen reader. */
  title: string
}>()
defineEmits<{ dismiss: [] }>()
const { open, opener, level, isTop } = useSurfaceContext()
const panel = useTemplateRef('panel')

watch([panel, open], async ([element, isOpen]) => {
  if (!element) return
  if (!isOpen) {
    if (element.contains(document.activeElement) && opener.value instanceof HTMLElement) opener.value.focus()
    return
  }
  // A kept panel is hidden until the page has rendered, and nothing in it can get the focus
  await nextTick()
  if (!open.value) return
  // It still has the attribute from the last time, and then `show()` does not move the focus
  element.removeAttribute('open')
  element.show()
}, { flush: 'post', immediate: true })
</script>

<template>
  <!-- Escape dismisses it only while the focus is inside: on the page the key belongs to the page -->
  <dialog
    ref="panel" :aria-label="title" :style="{ zIndex: 10 + level }"
    class="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none max-w-80 w-full overflow-y-auto border-l border-neutral-200 bg-white text-neutral-700 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
    @keydown.esc="isTop && !$event.defaultPrevented && $emit('dismiss')"
  >
    <slot />
  </dialog>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: 100% 0; }
@media (prefers-reduced-motion: reduce) {
  .surface-enter-active, .surface-leave-active { transition-duration: 1ms; }
}
</style>
