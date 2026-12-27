<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ resolve: [answer: boolean], dismiss: [] }>()

// What a surface has to see: the app, its router and its plugins
const route = useRoute()
const { $greeting } = useNuxtApp()
</script>

<template>
  <section class="confirm">
    <h2>{{ message }}</h2>
    <p>{{ $greeting }} from {{ route.path }}</p>
    <ConfirmButtons />
    <button class="no" @click="$emit('resolve', false)">
      No
    </button>
  </section>
</template>
