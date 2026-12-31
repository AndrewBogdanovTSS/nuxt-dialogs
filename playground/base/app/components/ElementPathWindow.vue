<script setup lang="ts">
/** The same content with a window of its own, for a surface without a presentation. */
defineEmits<{ dismiss: [] }>()
</script>

<template>
  <BaseDialog title="Around this text" class="inset-0 m-auto h-fit max-h-[90dvh] w-140 max-w-[calc(100vw-2rem)] rounded-lg" @dismiss="$emit('dismiss')">
    <ElementPath @dismiss="$emit('dismiss')" />
  </BaseDialog>
</template>
