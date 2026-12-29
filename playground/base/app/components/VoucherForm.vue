<script setup lang="ts">
/** Stands in a page and in a surface. Only a surface can close, so only there it has a second button. */
defineEmits<{ resolve: [voucher: string], dismiss: [] }>()
const surface = useSurfaceContext({ optional: true })
const voucher = ref('SPRING')
</script>

<template>
  <form :class="{ 'p-6': surface }" @submit.prevent="$emit('resolve', voucher)">
    <label class="block">
      Voucher
      <input v-model="voucher" class="field" name="voucher">
    </label>
    <div class="mt-4 flex gap-3">
      <button class="button">
        Use it
      </button>
      <button v-if="surface" class="button" type="button" @click="surface.dismiss()">
        Not now
      </button>
    </div>
  </form>
</template>
