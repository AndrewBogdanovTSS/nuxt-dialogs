<script setup lang="ts">
/** The links are in the HTML of the server. Their code and their hydration wait until the menu opens. */
import { LazyCategoryLinks } from '#components'
import type { Category } from '../categories'

defineProps<{ category: Category }>()
defineEmits<{ resolve: [title: string], dismiss: [] }>()
const { open } = useSurfaceContext()
// Not `open` itself in `hydrate`: Vue would update the links with it, and that ends the waiting
const hasOpened = new Promise<void>((resolve) => watch(open, (isOpen) => { if (isOpen) resolve() }, { immediate: true }))
const CategoryLinks = defineAsyncComponent({
  loader: () => Promise.resolve(LazyCategoryLinks),
  hydrate: (hydrate) => { hasOpened.then(hydrate) }
})
</script>

<template>
  <CategoryLinks :category @resolve="$emit('resolve', $event)" />
</template>
