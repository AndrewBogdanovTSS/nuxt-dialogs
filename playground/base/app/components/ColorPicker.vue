<script setup lang="ts">
defineProps<{ colors: string[] }>()
defineEmits<{ resolve: [color: string], dismiss: [] }>()
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Choose a color
    </h2>
    <div class="mt-4 flex flex-wrap gap-3">
      <button v-for="color in colors" :key="color" class="button" type="button" @click="$emit('resolve', color)">
        {{ color }}
      </button>
    </div>
    <button class="button mt-6" type="button" @click="$emit('dismiss')">
      None of them
    </button>
  </div>
</template>
