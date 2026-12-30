<script setup lang="ts">
/** A content that the page writes itself, in the slot of its `<SurfaceHost>`. */
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <slot />
</template>
