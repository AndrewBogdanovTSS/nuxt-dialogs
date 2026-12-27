<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ question: string }>()
const emit = defineEmits<{ resolve: [name: string], dismiss: [] }>()
const name = ref('')
</script>

<template>
  <form class="ask" @submit.prevent="emit('resolve', name)">
    <h2>{{ question }}</h2>
    <input v-model="name" name="name">
    <button>Save</button>
    <button type="button" class="no" @click="emit('dismiss')">Close</button>
  </form>
</template>
