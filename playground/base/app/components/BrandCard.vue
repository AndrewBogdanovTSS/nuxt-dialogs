<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
</script>

<template>
  <!-- In place of the one of the layer, for every surface that names it -->
  <AppModal :title data-from="app" class="border-t-8 border-primary">
    <slot />
  </AppModal>
</template>
