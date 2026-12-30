<script setup lang="ts">
const props = defineProps<{ sizes?: string[] }>()
defineEmits<{ resolve: [sizes: string[]], dismiss: [] }>()

const chosen = ref([...props.sizes ?? []])
</script>

<template>
  <form class="min-h-full flex flex-col" @submit.prevent="$emit('resolve', chosen)">
    <fieldset class="mx-6 my-5 grow space-y-2">
      <legend class="font-medium">
        Size
      </legend>
      <label v-for="size in ['S', 'M', 'L', 'XL']" :key="size" class="flex items-center gap-2">
        <input v-model="chosen" type="checkbox" name="size" :value="size">
        {{ size }}
      </label>
    </fieldset>
    <footer class="flex justify-end gap-3 px-6 py-4">
      <button class="button" type="button" @click="$emit('dismiss')">
        Cancel
      </button>
      <button class="button-main">
        Show the clothes
      </button>
    </footer>
  </form>
</template>
