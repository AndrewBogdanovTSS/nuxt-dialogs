<script setup lang="ts">
defineProps<{
  /** The id of the text in the content that says what happens. A screen reader reads it at once. */
  describedBy?: string
}>()
</script>

<template>
  <!-- A question that wants an answer: a click outside is none -->
  <BaseDialog
    role="alertdialog" closedby="closerequest" :aria-describedby="describedBy"
    class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-2xl"
  >
    <slot />
  </BaseDialog>
</template>
