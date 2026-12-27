<script setup lang="ts">
await new Promise((resolve) => setTimeout(resolve, import.meta.server ? 0 : 150))
</script>

<template>
  <h1>Later</h1>
</template>
