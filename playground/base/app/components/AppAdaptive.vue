<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
}>()
</script>

<template>
  <!-- A sheet at the bottom of a narrow screen, and a modal in the middle of a wide one -->
  <BaseDialog :title class="inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] max-w-none w-full rounded-t-lg [--surface-from:0_100%] lg:inset-0 lg:m-auto lg:h-fit lg:w-140 lg:rounded-lg lg:[--surface-from:0_1rem]">
    <slot />
  </BaseDialog>
</template>
