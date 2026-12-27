<script setup lang="ts">
const { presentation } = useSurfaceContext()
</script>

<template>
  <div class="modal" :data-name="presentation">
    <slot />
  </div>
</template>

<style>
.modal { position: fixed; inset: 0; }
</style>
