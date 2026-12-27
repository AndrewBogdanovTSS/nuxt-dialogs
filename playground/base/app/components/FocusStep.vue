<script setup lang="ts">
import { LazyFocusStep } from '#components'

const { step } = defineProps<{ step: number }>()
const emit = defineEmits<{ dismiss: [] }>()
const { open } = useSurfaces()
const next = (mode: 'stack' | 'replace') =>
  void open(LazyFocusStep, { step: step + 1 }, { presentation: 'modal', presentationProps: { title: `Step ${step + 1}` }, mode })
const leaveFirst = () => {
  next('stack')
  setTimeout(() => emit('dismiss'), 1000)
}
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Step {{ step }}
    </h2>
    <div class="mt-4 flex flex-wrap gap-3">
      <button class="button-main" type="button" @click="next('replace')">
        Next step, in place of this
      </button>
      <button class="button" type="button" @click="leaveFirst">
        Next step on top, and this one closes after a second
      </button>
      <button class="button" type="button" @click="$emit('dismiss')">
        Close
      </button>
    </div>
  </div>
</template>
