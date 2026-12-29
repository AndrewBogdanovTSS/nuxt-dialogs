<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ resolve: [answer: boolean] }>()
/** The surface that this component is the content of. Its type comes from here, and that is no circle. */
const isRemoving = computed(() => remove.isOpen)
</script>

<template>
  <section class="brand" :data-removing="isRemoving">
    <h2>{{ message }}</h2>
    <button @click="$emit('resolve', false)">
      Rather not
    </button>
  </section>
</template>
