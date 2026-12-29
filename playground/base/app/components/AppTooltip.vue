<script setup lang="ts">
/** A hint for its anchor, which names it with `aria-describedby`. It never takes the focus. */
defineProps<{
  /** The one that `aria-describedby` names. */
  id?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, anchor } = useSurfaceContext()
const tip = useTemplateRef('tip')
usePopover(tip)

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !open.value) return
  event.preventDefault()
  emit('dismiss')
}
// In the capture phase, so before the surface around it, which leaves a key alone that somebody has used
onMounted(() => document.addEventListener('keydown', onKeydown, true))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown, true))
</script>

<template>
  <!-- The space around the box belongs to it, so that the mouse can go there from the anchor -->
  <div :id ref="tip" popover="manual" role="tooltip" :class="{ 'at-anchor': anchor }" class="max-w-60 border-0 bg-transparent p-1.5">
    <p class="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white dark:bg-neutral-200 dark:text-neutral-900">
      <slot />
    </p>
  </div>
</template>

<style scoped>
.at-anchor { position-area: block-start; position-try-fallbacks: flip-block; margin: 0; }
.surface-enter-active, .surface-leave-active { transition: opacity 100ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
</style>
