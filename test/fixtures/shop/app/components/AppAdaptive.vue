<script setup lang="ts">
defineProps<{ columns?: number }>()
</script>

<template>
  <div class="shop-adaptive" :data-columns="columns">
    <slot />
  </div>
</template>
