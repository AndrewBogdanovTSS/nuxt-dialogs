<script setup lang="ts">
/** A part of the page and no dialog: it never takes the focus. */
defineProps<{
  /** The name of the banner for a screen reader. */
  title: string
}>()
const { level } = useSurfaceContext()
</script>

<template>
  <aside :aria-label="title" :style="{ zIndex: 10 + level }" class="fixed inset-x-0 bottom-0 border-t border-emerald-800 bg-emerald-950 text-white shadow-xl">
    <slot />
  </aside>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: 0 100%; }
@media (prefers-reduced-motion: reduce) {
  .surface-enter-active, .surface-leave-active { transition-duration: 1ms; }
}
</style>
