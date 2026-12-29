<script setup lang="ts">
defineProps<{ logo?: 'light' | 'dark' }>()
</script>

<template>
  <div class="brand-adaptive" :data-logo="logo">
    <slot />
  </div>
</template>
