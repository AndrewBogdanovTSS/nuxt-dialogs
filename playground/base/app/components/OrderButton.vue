<script setup lang="ts">
const { resolve, dismiss, presentation, level } = useSurfaceContext<number>()
</script>

<template>
  <div>
    <p class="text-sm text-slate-500">
      This button is in a surface with the presentation {{ presentation }}, at level {{ level }}.
    </p>
    <div class="mt-3 flex gap-3">
      <button class="button-main" type="button" @click="resolve(4711)">
        Order now
      </button>
      <button class="button" type="button" @click="dismiss()">
        Not yet
      </button>
    </div>
  </div>
</template>
