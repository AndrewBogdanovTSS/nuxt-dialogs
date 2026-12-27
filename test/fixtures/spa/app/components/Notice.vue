<script setup lang="ts">
defineEmits<{ resolve: [] }>()
await Promise.resolve()
</script>

<template>
  <section class="notice">
    <button @click="$emit('resolve')">
      OK
    </button>
  </section>
</template>
