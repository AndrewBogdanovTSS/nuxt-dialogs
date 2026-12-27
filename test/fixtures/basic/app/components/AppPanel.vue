<script setup lang="ts">
const { presentation } = useSurfaceContext()
</script>

<template>
  <div class="panel" :data-name="presentation">
    <slot />
  </div>
</template>

<style>
.panel { position: fixed; inset: 0 0 0 auto; }
</style>
