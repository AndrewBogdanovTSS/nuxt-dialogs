<script setup lang="ts">
/**
 * A chapter in the header, on the page of an example: a button for the links to its pages. They come in the presentation
 * `megaMenu` that people copy from here. The mouse opens it too, with the delays of `ShopHeaderEntry.vue`.
 */
import { ChapterMenu } from '#components'
import type { Chapter } from '../chapters'

// The classes are for the button
defineOptions({ inheritAttrs: false })
const { chapter } = defineProps<{ chapter: Chapter }>()
const isOpen = defineModel<boolean>('open', { required: true })
const id = useId()
const button = useTemplateRef('button')
const menu = defineSurface(ChapterMenu, { presentation: 'megaMenu', presentationProps: { title: chapter.name, id }, anchor: button })

let timer: ReturnType<typeof setTimeout> | undefined
/** What somebody does next takes the place of what has not happened yet. */
const set = (value: boolean, delay = 0) => {
  clearTimeout(timer)
  if (delay === 0) isOpen.value = value
  else timer = setTimeout(() => { isOpen.value = value }, delay)
}
onBeforeUnmount(() => clearTimeout(timer))

let isMouseOver = false
/** Not `pointerenter`: that one also comes when a dialog closes above a mouse that stands still. */
const onMove = ({ pointerType }: PointerEvent) => {
  if (pointerType !== 'mouse' || isMouseOver) return
  isMouseOver = true
  set(true, 100)
}
const onLeave = ({ pointerType }: PointerEvent) => {
  if (pointerType !== 'mouse') return
  isMouseOver = false
  set(false, 200)
}
/** The mouse has opened it on its way to the button, so a click does not close it again. A key has no `detail`. */
const onClick = ({ detail }: MouseEvent) => set(detail > 0 && isMouseOver ? true : !isOpen.value)
/** The menu would cover what has the focus. */
const onFocusout = ({ currentTarget, relatedTarget }: FocusEvent) => {
  if (relatedTarget instanceof Node && currentTarget instanceof Node && !currentTarget.contains(relatedTarget)) set(false)
}
</script>

<template>
  <!-- The menu is inside of this element, so the mouse does not leave it on the way from the button to the menu -->
  <li class="h-13 flex items-center" @pointermove="onMove" @pointerleave="onLeave" @focusout="onFocusout">
    <button ref="button" type="button" :aria-expanded="isOpen" :aria-controls="id" v-bind="$attrs" @click="onClick">
      {{ chapter.name }}
      <PageIcon name="open" class="hidden transition-transform duration-350 sm:block" :class="isOpen ? '-rotate-90' : 'rotate-90'" />
    </button>
    <SurfaceHost v-model:open="isOpen" :surface="menu" :props="{ chapter }" />
  </li>
</template>
