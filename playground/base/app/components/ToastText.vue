<script setup lang="ts">
defineProps<{
  text: string
  /** A button that answers, such as "Undo". */
  action?: string
}>()
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <div class="flex items-center gap-4 py-2 pl-4 pr-2">
    <p class="grow py-1">
      {{ text }}
    </p>
    <button v-if="action" class="cursor-pointer rounded px-2 py-1 font-medium underline" type="button" @click="$emit('resolve')">
      {{ action }}
    </button>
    <button class="cursor-pointer rounded px-2 py-1" type="button" aria-label="Close the message" @click="$emit('dismiss')">
      ✕
    </button>
  </div>
</template>
