<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
</script>

<template>
  <AppModal :title data-from="layer">
    <slot />
  </AppModal>
</template>
