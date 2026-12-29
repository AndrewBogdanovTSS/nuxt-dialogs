<script setup lang="ts">
defineProps<{ side?: 'left' | 'right' }>()
const { presentation } = useSurfaceContext()
</script>

<template>
  <div class="panel" :data-name="presentation" :data-side="side">
    <slot />
  </div>
</template>

<style>
.panel { position: fixed; inset: 0 0 0 auto; }
</style>
