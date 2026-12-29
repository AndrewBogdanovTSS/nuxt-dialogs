<script setup lang="ts">
/** Nothing here is imported: `remove` is an auto-import from `app/surfaces.ts` of the highest layer that has it. */
const { stack } = useSurfaces()
const names = computed(() => stack.value.map(({ content }) => content.name).join())
const answer = ref('none')
const ask = () => {
  answer.value = String(confirm('Does the browser ask?'))
}
</script>

<template>
  <button id="remove" @click="remove.open({ message: 'By import?' })">
    Remove
  </button>
  <button id="keep" @click="remove.close()">
    Keep
  </button>
  <button id="ask-browser" @click="ask">
    Ask
  </button>
  <p id="state">
    {{ remove.isOpen }} {{ names }} {{ answer }}
  </p>
</template>
