<script setup lang="ts">
// Outlives the pages, so that a test can see how their surfaces ended
const log = useState<string[]>('log', () => [])
</script>

<template>
  <NuxtPage />
  <pre>{{ log.join(', ') }}</pre>
</template>
