<script setup lang="ts">
defineProps<{ message: string }>()
const emit = defineEmits<{ resolve: [answer: boolean], dismiss: [] }>()

// What a surface has to see: the app, its router and its plugins
const route = useRoute()
const { $greeting } = useNuxtApp()

const { open } = useSurfaces()
const askAgain = async () => {
  const again = await open('sure', { message: 'Really?' })
  if (again.status === 'resolved') emit('resolve', again.value)
}
</script>

<template>
  <section class="confirm">
    <h2>{{ message }}</h2>
    <p>{{ $greeting }} from {{ route.path }}</p>
    <ConfirmButtons />
    <button class="again" @click="askAgain">
      Ask again
    </button>
    <button class="no" @click="$emit('resolve', false)">
      No
    </button>
  </section>
</template>
