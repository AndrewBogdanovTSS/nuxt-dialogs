<script setup lang="ts">
/** One entry of the navigation: a link to its category, and a button next to it that opens the menu. The mouse opens it too. */
import { CategoryMenu } from '#components'
import type { SurfaceResult } from 'vue-hoverboard'
import type { Category } from '../categories'

const { category } = defineProps<{ category: Category }>()
defineEmits<{ result: [result: SurfaceResult] }>()
const isOpen = defineModel<boolean>('open', { required: true })
const id = useId()
const button = useTemplateRef('button')
const menu = defineSurface(CategoryMenu, { presentation: 'megaMenu', presentationProps: { title: category.title, id }, anchor: button })

let timer: ReturnType<typeof setTimeout> | undefined
/** What the user does next takes the place of what has not happened yet. */
const set = (value: boolean, delay = 0) => {
  clearTimeout(timer)
  if (delay === 0) isOpen.value = value
  else timer = setTimeout(() => { isOpen.value = value }, delay)
}
onBeforeUnmount(() => clearTimeout(timer))

/** A finger has no way to stand over something, but it causes the same events. */
let isMouseOver = false
const onPointer = ({ type, pointerType }: PointerEvent) => {
  if (pointerType !== 'mouse') return
  isMouseOver = type === 'pointerenter'
  // The next entry opens before this one closes, so there is always a menu on the way to it
  set(isMouseOver, isMouseOver ? 100 : 200)
}
/** The mouse has opened it on its way to the button, so a click does not close it again. A key has no `detail`. */
const onClick = ({ detail }: MouseEvent) => set(detail > 0 && isMouseOver ? true : !isOpen.value)
/** The menu would cover what has the focus. */
const onFocusout = ({ currentTarget, relatedTarget }: FocusEvent) => {
  if (relatedTarget instanceof Node && currentTarget instanceof Node && !currentTarget.contains(relatedTarget)) set(false)
}
</script>

<template>
  <!-- The menu is inside of this element, so the mouse does not leave it on the way from the entry to the menu -->
  <li class="flex items-center gap-1 p-3" @pointerenter="onPointer" @pointerleave="onPointer" @focusout="onFocusout">
    <NuxtLink
      :to="category.to" class="rounded-md px-1 font-medium decoration-2 decoration-primary underline-offset-8" :class="{ underline: isOpen }"
      @click.exact="set(false)"
    >
      {{ category.title }}
    </NuxtLink>
    <button
      ref="button" type="button" :aria-label="`More for ${category.title}`" :aria-expanded="isOpen" :aria-controls="id"
      class="size-8 grid cursor-pointer place-items-center rounded-md" @click="onClick"
    >
      <PageIcon name="open" class="rotate-90" />
    </button>
    <SurfaceHost v-model:open="isOpen" :surface="menu" :props="{ category }" keep-mounted @result="$emit('result', $event)" />
  </li>
</template>
