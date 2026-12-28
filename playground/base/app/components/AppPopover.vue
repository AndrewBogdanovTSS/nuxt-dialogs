<script setup lang="ts">
/** A dialog at an element. The page stays usable: the focus moves in, and can leave. */
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { anchor } = useSurfaceContext()
const popover = useTemplateRef('popover')
usePopover(popover)
useClickAway(popover, () => emit('dismiss'))
useFocusReturn(popover)
</script>

<template>
  <dialog
    ref="popover" popover="manual" :aria-label="title" :class="{ 'at-anchor': anchor }"
    class="max-h-[80dvh] w-80 overflow-y-auto border border-neutral-200 rounded-lg bg-white p-0 text-neutral-700 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
  >
    <slot />
  </dialog>
</template>

<style scoped>
/* Below the anchor, with the ends in one line. On the other side when there is no room. */
.at-anchor { position-area: block-end span-inline-start; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; margin: 0.5rem 0; }
.surface-enter-active, .surface-leave-active { transition: opacity 150ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
</style>
