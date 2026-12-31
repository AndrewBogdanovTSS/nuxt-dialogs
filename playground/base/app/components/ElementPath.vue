<script setup lang="ts">
/** Says which elements of the page stand around it. */
defineEmits<{ dismiss: [] }>()
const root = useTemplateRef('root')
const path = ref<string[]>([])
onMounted(() => {
  for (let element: Element | null = root.value; element; element = element.parentElement) path.value.unshift(element.localName)
})
</script>

<template>
  <div ref="root" class="p-6">
    <h2 class="text-xl font-semibold">
      Around this text
    </h2>
    <p class="mt-2">
      These are all elements of the page from the outermost one to this text:
    </p>
    <ol class="mt-4 flex flex-wrap gap-2">
      <li v-for="(name, index) in path" :key="index">
        <code>{{ name }}</code>
      </li>
    </ol>
    <button class="button mt-6" type="button" @click="$emit('dismiss')">
      Close
    </button>
  </div>
</template>
