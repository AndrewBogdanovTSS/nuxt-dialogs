<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
  /** The id of the text in the content that says what happens. A screen reader reads it at once. */
  describedBy?: string
}>()
</script>

<template>
  <!-- A question that wants an answer: a click outside is none -->
  <BaseDialog
    :title role="alertdialog" closedby="closerequest" :aria-describedby="describedBy"
    class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-lg"
  >
    <slot />
  </BaseDialog>
</template>
