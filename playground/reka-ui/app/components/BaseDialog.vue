<script setup lang="ts">
/** Takes what the `BaseDialog.vue` of the first playground takes. `reka-ui` holds the focus, knows Escape and locks the page. */
import { DialogContent, DialogDescription, DialogOverlay, DialogRoot, DialogTitle } from 'reka-ui'
import type { StyleValue } from 'vue'

defineOptions({ inheritAttrs: false })
const { closedby = 'any' } = defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
  /** As the attribute of `<dialog>`. With `closerequest`, a click outside does nothing. */
  closedby?: 'any' | 'closerequest'
  /** The id of the text in the content that says what happens. */
  ariaDescribedby?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useSurfaceContext()
const attrs = useAttrs()
const style = computed(() => attrs.style as StyleValue)
const rest = computed(() => ({ ...attrs, style: undefined }))
const box = useTemplateRef('box')
/**
 * While its content loads, the window is not in the page yet. `reka-ui` has to wait for that: only then can it hide the
 * rest of the page from a screen reader.
 */
const isInPage = ref(false)
onMounted(() => {
  isInPage.value = true
})

const onUpdate = (isOpen: boolean) => {
  if (!isOpen) emit('dismiss')
}

// `reka-ui` knows only the element that had the focus, and that is gone when another dialog was replaced
watch(open, (isOpen) => {
  if (!isOpen && box.value?.contains(document.activeElement) && opener.value instanceof HTMLElement) opener.value.focus()
}, { flush: 'post' })
</script>

<template>
  <!-- One root element for the transition. Its background is the backdrop, and the overlay locks the page. -->
  <!-- The server hides a closed surface with a style, and the browser shows it again on the root element only -->
  <div ref="box" class="backdrop fixed inset-0 z-10 bg-neutral-950/40" :style>
    <DialogRoot :open="open && isInPage" @update:open="onUpdate">
      <DialogOverlay class="absolute inset-0" />
      <DialogContent
        force-mount v-bind="rest" :aria-describedby="ariaDescribedby"
        class="box absolute overflow-y-auto bg-white text-neutral-700 shadow-xl dark:bg-neutral-900 dark:text-neutral-300 dark:ring-1 dark:ring-white/10"
        @interact-outside="closedby === 'closerequest' && $event.preventDefault()"
      >
        <DialogTitle class="sr-only">
          {{ title }}
        </DialogTitle>
        <!-- The text is in the content. In development `reka-ui` warns when it does not find an element of its own. -->
        <DialogDescription v-if="ariaDescribedby" hidden />
        <slot />
      </DialogContent>
    </DialogRoot>
  </div>
</template>

<style>
.backdrop.surface-enter-active, .backdrop.surface-leave-active, .box { transition: opacity 200ms, translate 200ms; }
.backdrop.surface-enter-active { transition: opacity 300ms ease-out; }
.backdrop.surface-enter-from, .backdrop.surface-leave-to { opacity: 0; translate: none; }
.backdrop:is(.surface-enter-from, .surface-leave-to) .box { translate: var(--surface-from, 0 1rem); }
</style>
