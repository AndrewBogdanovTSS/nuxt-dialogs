<script setup lang="ts">
defineProps<{ size?: 'md' | 'lg' }>()
</script>

<template>
  <div class="shop-modal" :data-size="size">
    <slot />
  </div>
</template>
