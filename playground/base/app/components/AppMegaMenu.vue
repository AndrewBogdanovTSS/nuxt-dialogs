<script setup lang="ts">
/** The links below their button. They are navigation, so they have no role `menu`, and the focus stays on the button. */
defineProps<{
  /** The name of the navigation for a screen reader. */
  title: string
  /** For `aria-controls` of its button. */
  id?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const nav = useTemplateRef('nav')
useClickAway(nav, () => emit('dismiss'))
useFocusReturn(nav)
</script>

<template>
  <!-- Its host stands in the header, so it needs no anchor for its place -->
  <nav :id ref="nav" :aria-label="title" class="absolute inset-x-0 top-full z-10 border border-neutral-200 rounded-b-lg bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
    <slot />
  </nav>
</template>

<style scoped>
.surface-enter-active { transition: opacity 300ms ease; }
.surface-leave-active { transition: opacity 300ms ease, z-index 0s 300ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
/*
 * When the next menu comes, this one goes below it at once and leaves when that one is solid. So there is no empty moment
 * between them. The delay of `z-index` above holds it there when the next one has arrived and this rule ends.
 */
body:has(nav.surface-enter-active) .surface-leave-active { z-index: 9; transition: opacity 150ms ease 300ms; }
</style>
