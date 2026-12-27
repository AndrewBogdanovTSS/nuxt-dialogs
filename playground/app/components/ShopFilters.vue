<script setup lang="ts">
const props = defineProps<{ sizes?: string[] }>()
defineEmits<{ resolve: [sizes: string[]], dismiss: [] }>()

const chosen = ref([...props.sizes ?? []])
</script>

<template>
  <form class="h-full flex flex-col p-6" @submit.prevent="$emit('resolve', chosen)">
    <h2 class="text-xl font-semibold">
      Filters
    </h2>
    <fieldset class="mt-4 grow space-y-2">
      <legend class="font-medium">
        Size
      </legend>
      <label v-for="size in ['S', 'M', 'L', 'XL']" :key="size" class="flex items-center gap-2">
        <input v-model="chosen" type="checkbox" name="size" :value="size">
        {{ size }}
      </label>
    </fieldset>
    <div class="mt-6 flex justify-end gap-3">
      <button class="button" type="button" @click="$emit('dismiss')">
        Cancel
      </button>
      <button class="button-main">
        Show the clothes
      </button>
    </div>
  </form>
</template>
