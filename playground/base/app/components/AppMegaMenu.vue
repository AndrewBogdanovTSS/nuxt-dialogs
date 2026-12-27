<script setup lang="ts">
/** The links below their button. They are navigation, so they have no role `menu`, and the focus stays on the button. */
defineProps<{
  /** The name of the navigation for a screen reader. */
  title: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const nav = useTemplateRef('nav')
useClickAway(nav, () => emit('dismiss'))
useFocusReturn(nav)
</script>

<template>
  <!-- Its host stands in the header, so it needs no anchor for its place -->
  <nav ref="nav" :aria-label="title" class="absolute inset-x-0 top-full z-10 border border-slate-200 rounded-b-xl bg-white shadow-xl">
    <slot />
  </nav>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 150ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
</style>
