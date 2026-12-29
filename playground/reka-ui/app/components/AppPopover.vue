<script setup lang="ts">
/** Takes what the `AppPopover.vue` of the first playground takes. `reka-ui` finds the place, also in an older browser. */
import { PopoverAnchor, PopoverContent, PopoverRoot } from 'reka-ui'

defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, anchor, isLoading } = useSurfaceContext()
const box = useTemplateRef('box')
useFocusReturn(box)
/**
 * While its content loads, the window is not in the page yet, and `reka-ui` has to wait for that. The first popover can
 * come too early all the same: `reka-ui` loads a part of it late, and Vue does not wait for that. So it stays hidden and
 * closed until the content is there. Otherwise it would be empty, and the focus would not find anything inside.
 */
const isInPage = ref(false)
onMounted(() => {
  isInPage.value = true
})

const onUpdate = (isOpen: boolean) => {
  if (!isOpen) emit('dismiss')
}
/** A click on the anchor is left to the page. */
const onOutside = (event: Event) => {
  if (event.target instanceof Node && anchor.value?.contains(event.target)) event.preventDefault()
}
</script>

<template>
  <div ref="box" :class="{ invisible: isLoading }">
    <PopoverRoot :open="open && isInPage && !isLoading" @update:open="onUpdate">
      <PopoverAnchor :reference="anchor ?? undefined" />
      <PopoverContent
        force-mount align="end" :side-offset="8" :collision-padding="8" :aria-label="title"
        class="z-10 max-h-[80dvh] w-80 overflow-y-auto border border-neutral-200 rounded-lg bg-white text-neutral-700 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
        @interact-outside="onOutside"
      >
        <slot />
      </PopoverContent>
    </PopoverRoot>
  </div>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 150ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
</style>
