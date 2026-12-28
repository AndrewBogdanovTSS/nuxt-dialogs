<script setup lang="ts">
defineEmits<{ resolve: [code: string], dismiss: [] }>()
</script>

<template>
  <div class="mx-auto max-w-4xl flex flex-wrap items-center gap-3 p-4">
    <p class="grow">
      Spring sale: 20% off everything until Sunday.
    </p>
    <button class="button-main" type="button" @click="$emit('resolve', 'SPRING20')">
      Use the code
    </button>
    <button class="cursor-pointer rounded-md px-3.5 py-2 text-sm font-medium hover:bg-white/10" type="button" @click="$emit('dismiss')">
      Close
    </button>
  </div>
</template>
