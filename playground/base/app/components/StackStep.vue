<script setup lang="ts">
import { LazyStackStep } from '#components'
import type { SurfaceMode } from 'vue-hoverboard'

const { depth } = defineProps<{ depth: number }>()
defineEmits<{ dismiss: [] }>()
const { open, closeTop, closeAll } = useSurfaces()
const openNext = (mode: SurfaceMode): void => {
  void open(LazyStackStep, { depth: depth + 1 }, { presentation: 'modal', presentationProps: { title: `Dialog ${depth + 1}` }, mode })
}
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Dialog {{ depth }}
    </h2>
    <div class="mt-4 flex flex-wrap gap-3">
      <button class="button-main" type="button" @click="openNext('stack')">
        Open another
      </button>
      <button class="button" type="button" @click="openNext('replace')">
        Open one in place of this
      </button>
      <button class="button" type="button" @click="closeTop()">
        Close the top one
      </button>
      <button class="button" type="button" @click="closeAll()">
        Close all
      </button>
    </div>
  </div>
</template>
