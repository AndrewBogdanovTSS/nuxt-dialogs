<script setup lang="ts">
defineEmits<{ dismiss: [] }>()
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Contact from the layer
    </h2>
    <button class="button mt-6" type="button" @click="$emit('dismiss')">
      Close
    </button>
  </div>
</template>
