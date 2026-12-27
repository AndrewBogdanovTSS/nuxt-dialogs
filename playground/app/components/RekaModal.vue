<script setup lang="ts">
/** The same as `BaseDialog.vue`, built on `reka-ui`: that holds the focus, knows Escape and locks the page. */
import { DialogContent, DialogDescription, DialogOverlay, DialogRoot, DialogTitle } from 'reka-ui'

defineOptions({ inheritAttrs: false })
const { role = 'dialog' } = defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
  /** `alertdialog` for a question that wants an answer: a click outside is none. */
  role?: 'dialog' | 'alertdialog'
  /** The id of the text in the content that says what happens. */
  describedBy?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useSurfaceContext()
const box = useTemplateRef('box')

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
  <div ref="box" class="reka-modal fixed inset-0 z-10 bg-slate-900/40">
    <DialogRoot :open @update:open="onUpdate">
      <DialogOverlay class="absolute inset-0" />
      <DialogContent
        force-mount v-bind="$attrs" :role :aria-describedby="describedBy"
        class="reka-content absolute overflow-y-auto bg-white text-slate-900 shadow-xl"
        @interact-outside="role === 'alertdialog' && $event.preventDefault()"
      >
        <DialogTitle class="sr-only">
          {{ title }}
        </DialogTitle>
        <!-- The text is in the content. In development `reka-ui` warns when it does not find an element of its own. -->
        <DialogDescription v-if="describedBy" hidden />
        <slot />
      </DialogContent>
    </DialogRoot>
  </div>
</template>

<style>
.reka-modal.surface-enter-active, .reka-modal.surface-leave-active, .reka-content { transition: opacity 200ms, translate 200ms; }
.reka-modal.surface-enter-from, .reka-modal.surface-leave-to { opacity: 0; translate: none; }
.reka-modal:is(.surface-enter-from, .surface-leave-to) .reka-content { translate: var(--surface-from, 0 1rem); }
</style>
