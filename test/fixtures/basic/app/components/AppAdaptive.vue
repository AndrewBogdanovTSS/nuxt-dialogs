<script setup lang="ts">
const { presentation } = useSurfaceContext()
</script>

<template>
  <div class="adaptive" :data-name="presentation">
    <slot />
  </div>
</template>

<style>
.adaptive { position: fixed; inset: auto 0 0; }
@media (min-width: 1024px) { .adaptive { inset: 100px auto auto 100px; } }
</style>
