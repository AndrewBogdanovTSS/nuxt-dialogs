<script setup lang="ts">
defineEmits<{ dismiss: [] }>()
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Help
    </h2>
    <p class="mt-4">
      The postcode decides which day we can deliver. In Vienna it begins with 1, and the two digits in the middle are the district.
    </p>
    <p class="mt-4">
      You can go on typing while you read this.
    </p>
    <button class="button mt-6" type="button" @click="$emit('dismiss')">
      Close
    </button>
  </div>
</template>
