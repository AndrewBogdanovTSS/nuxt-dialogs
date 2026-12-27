<script setup lang="ts">
/** A modal for `whileLoading: 'show'`: it draws what the user sees until the content is there. */
const { isLoading } = useSurfaceContext()
</script>

<template>
  <AppModal>
    <div v-if="isLoading" role="status" aria-label="Loading" class="animate-pulse p-6 space-y-4">
      <div class="h-7 w-40 rounded bg-slate-200" />
      <div class="h-10 rounded bg-slate-200" />
      <div class="h-10 rounded bg-slate-200" />
    </div>
    <slot />
  </AppModal>
</template>
