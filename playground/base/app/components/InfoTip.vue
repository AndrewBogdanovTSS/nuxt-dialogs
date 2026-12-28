<script setup lang="ts">
import { HintText } from '#components'

/** A small button with a hint, which shows for the mouse and for the keyboard. */
defineProps<{
  /** What a screen reader calls the button. */
  label: string
  text: string
}>()
const id = useId()
const button = useTemplateRef('button')
const isOpen = ref(false)
const hint = defineSurface(HintText, { presentation: 'tooltip', presentationProps: { id }, mode: 'detached', anchor: button })
</script>

<template>
  <!-- The hint is inside of this element, so the mouse does not leave it on the way from the button to the hint -->
  <span class="inline-block" @mouseenter="isOpen = true" @mouseleave="isOpen = false" @focusin="isOpen = true" @focusout="isOpen = false">
    <button
      ref="button" type="button" :aria-label="label" :aria-describedby="isOpen ? id : undefined"
      class="size-6 cursor-help border border-neutral-400 rounded-full bg-white text-sm font-semibold dark:border-neutral-600 dark:bg-neutral-800"
    >
      ?
    </button>
    <SurfaceHost v-model:open="isOpen" :surface="hint" :props="{ text }" />
  </span>
</template>
