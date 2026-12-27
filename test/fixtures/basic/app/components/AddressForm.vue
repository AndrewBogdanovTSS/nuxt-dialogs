<script setup lang="ts">
defineEmits<{ resolve: [city: string] }>()
const city = ref('')
</script>

<template>
  <form @submit.prevent="$emit('resolve', city)">
    <input v-model="city">
    <button>Save</button>
  </form>
</template>
