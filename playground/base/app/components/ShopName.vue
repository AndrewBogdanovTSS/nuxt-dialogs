<script setup lang="ts">
defineEmits<{ dismiss: [] }>()
const shop = inject('shop', 'nobody')
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Who provides?
    </h2>
    <p class="mt-4">
      The shop comes from: {{ shop }}
    </p>
    <button class="button mt-6" type="button" @click="$emit('dismiss')">
      Close
    </button>
  </div>
</template>
