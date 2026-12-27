<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ resolve: [answer: boolean] }>()
</script>

<template>
  <section class="shop">
    <h2>{{ message }}</h2>
    <button @click="$emit('resolve', true)">
      Yes
    </button>
  </section>
</template>
