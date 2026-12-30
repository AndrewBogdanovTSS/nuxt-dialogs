<script setup lang="ts">
/** The heading of a content that opens in several presentations. A panel has the same one in its header. */
const { presentation } = useSurfaceContext()
</script>

<template>
  <h2 v-if="presentation !== 'panel'" class="text-xl font-semibold">
    <slot />
  </h2>
</template>
