<script setup lang="ts">
defineProps<{ name: string }>()
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Delete the address?
    </h2>
    <p id="delete-text" class="mt-2">
      {{ name }} will be gone for good.
    </p>
    <div class="mt-6 flex justify-end gap-3">
      <!-- The focus starts at the safe answer -->
      <button class="button" autofocus @click="$emit('dismiss')">
        Keep it
      </button>
      <button class="cursor-pointer rounded-md bg-red-700 px-4 py-2 text-white font-medium hover:bg-red-800" @click="$emit('resolve')">
        Delete
      </button>
    </div>
  </div>
</template>
