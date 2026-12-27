<script setup lang="ts">
const { resolve, level } = useSurfaceContext<boolean>()
</script>

<template>
  <button class="yes" @click="resolve(true)">
    Yes {{ level }}
  </button>
</template>
