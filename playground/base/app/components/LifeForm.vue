<script setup lang="ts">
/** Tells the page how far it has come. */
const emit = defineEmits<{ resolve: [answer: string], dismiss: [], step: [name: 'shown' | 'answered' | 'gone'] }>()
onMounted(() => emit('step', 'shown'))
onBeforeUnmount(() => emit('step', 'gone'))
const answer = () => {
  emit('step', 'answered')
  emit('resolve', 'Yes')
}
// In place of a request to a server
await new Promise((resolve) => {
  setTimeout(resolve, 400)
})
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Shall we go on?
    </h2>
    <p class="mt-2">
      This content had to wait for its data, and the window waited with it.
    </p>
    <div class="mt-6 flex flex-wrap gap-3">
      <button class="button-main" type="button" @click="answer">
        Yes
      </button>
      <button class="button" type="button" @click="$emit('dismiss')">
        Close
      </button>
    </div>
  </div>
</template>
