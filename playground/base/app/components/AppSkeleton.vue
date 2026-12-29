<script setup lang="ts">
/** A modal for `whileLoading: 'show'`: it draws what the user sees until the content is there. */
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
}>()
const { isLoading } = useSurfaceContext()
</script>

<template>
  <AppModal :title>
    <div v-if="isLoading" role="status" aria-label="Loading" class="animate-pulse p-6 space-y-4">
      <div class="h-7 w-40 rounded bg-accented" />
      <div class="h-10 rounded bg-accented" />
      <div class="h-10 rounded bg-accented" />
    </div>
    <slot />
  </AppModal>
</template>
