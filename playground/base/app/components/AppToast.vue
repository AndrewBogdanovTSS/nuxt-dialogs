<script setup lang="ts">
/** A message that leaves by itself. It waits for its turn and until somebody can hear it, and only then its time begins. */
const { seconds = 6 } = defineProps<{
  /** How long it stays. With 0 it stays until somebody closes it. */
  seconds?: number
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useSurfaceContext()
const toast = useTemplateRef('toast')
/** Text that comes into the live region is read out, so it comes when its turn does, and not before. */
const isSaid = ref(false)

/** How many stand there at once. */
const PLACES = 3
const STEP = 200
let left = 0
const tick = () => {
  const element = toast.value
  if (!element || !open.value) return
  // Nobody hears the page behind a modal dialog, and nobody sees a tab in the background
  const isNoticed = !document.hidden && !document.querySelector(':modal') && !element.closest('[inert]')
  // Whoever reads it or is on its button gets the whole time again
  left = isSaid.value && isNoticed && !element.matches(':hover, :focus-within') ? left - STEP : seconds * 1000
  if (!isSaid.value) isSaid.value = isNoticed && [...element.parentElement?.children ?? []].indexOf(element) < PLACES
  if (seconds > 0 && left <= 0) emit('dismiss')
}
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  tick()
  timer = setInterval(tick, STEP)
})
onBeforeUnmount(() => clearInterval(timer))

// It never takes the focus. Whoever has gone to its button goes back to where they were.
watch(open, (isOpen) => {
  if (!isOpen && toast.value?.contains(document.activeElement) && opener.value instanceof HTMLElement) opener.value.focus()
}, { flush: 'post' })
</script>

<template>
  <div ref="toast" class="empty:hidden">
    <div v-if="isSaid" class="toast pointer-events-auto rounded-lg bg-neutral-900 text-white shadow-xl dark:bg-neutral-100 dark:text-neutral-900">
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* It comes in later than its surface, so the enter classes of the surface are too early for it */
.toast { animation: come 200ms; }
@keyframes come { from { opacity: 0; translate: 0 1rem; } }
.surface-leave-active { transition: opacity 200ms; }
.surface-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .toast { animation: none; }
  .surface-leave-active { transition-duration: 1ms; }
}
</style>
