<script setup lang="ts">
import { LazyColorPicker } from '#components'

defineEmits<{ resolve: [gift: { text: string, paper: string }], dismiss: [] }>()
const text = ref('')
const paper = ref('Red')
const button = useTemplateRef('button')
/** Its button is in this surface, so the menu renders in here too, and the focus can reach it. */
const menu = defineSurface(LazyColorPicker, { presentation: 'popover', presentationProps: { title: 'Paper' }, anchor: button })
const choose = async () => {
  if (menu.isOpen) return menu.close()
  const answer = await menu.open({ colors: ['Red', 'Green', 'Blue'] })
  if (answer.status === 'resolved') paper.value = answer.value
}
</script>

<template>
  <form class="p-6" @submit.prevent="$emit('resolve', { text, paper })">
    <h2 class="text-xl font-semibold">
      Wrap it as a gift
    </h2>
    <!-- The label has no box of its own, so the hint is in the row of the field, and in its middle -->
    <div class="grid grid-cols-[1fr_auto] mt-4 items-center gap-x-2">
      <label class="contents">
        <span class="col-span-2">Text on the card</span>
        <input v-model="text" class="field" name="text" autocomplete="off">
      </label>
      <InfoTip label="How long can the text be?" text="Up to three lines." />
    </div>
    <button ref="button" class="button mt-4" type="button" :aria-expanded="menu.isOpen" @click="choose">
      Paper: {{ paper }}
    </button>
    <div class="mt-6 flex gap-3">
      <button class="button-main">
        Wrap it
      </button>
      <button class="button" type="button" @click="$emit('dismiss')">
        Cancel
      </button>
    </div>
  </form>
</template>
