<script setup lang="ts">
const { when } = defineProps<{ when: 'setup' | 'click' }>()
defineEmits<{ dismiss: [] }>()

if (when === 'setup') throw new Error('There is no stock data')
const fail = () => {
  throw new Error('The button is broken')
}
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      A broken button
    </h2>
    <label class="mt-4 block">
      What you typed stays
      <input class="field" name="typed">
    </label>
    <div class="mt-6 flex gap-3">
      <button class="button-main" type="button" @click="fail">
        Fail
      </button>
      <button class="button" type="button" @click="$emit('dismiss')">
        Close
      </button>
    </div>
  </div>
</template>
