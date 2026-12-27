<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ resolve: [answer: boolean] }>()
</script>

<template>
  <section class="brand">
    <h2>{{ message }}</h2>
    <button @click="$emit('resolve', false)">
      Rather not
    </button>
  </section>
</template>
