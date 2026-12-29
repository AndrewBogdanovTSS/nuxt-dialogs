<script setup lang="ts">
/**
 * Takes what `BaseDialog.vue` takes, for a page where somebody else puts something above the window: a cookie banner, a
 * chat, address suggestions. The mouse, the keyboard and a screen reader still reach it. `focus-trap` holds the focus.
 */
import { createFocusTrap } from 'focus-trap'
import type { StyleValue } from 'vue'

/** What the others put into `body`. Each new widget of the page needs its selector here. */
const WIDGETS = '.their-chat'

defineOptions({ inheritAttrs: false })
const { closedby = 'any' } = defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
  /** As the attribute of `<dialog>`. With `closerequest`, a click outside does nothing. */
  closedby?: 'any' | 'closerequest'
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, isTop, isActive, opener } = useSurfaceContext()
const attrs = useAttrs()
const style = computed(() => attrs.style as StyleValue)
const rest = computed(() => ({ ...attrs, style: undefined }))
const box = useTemplateRef('box')

const findWidgets = () => [...document.querySelectorAll<HTMLElement>(WIDGETS)]

/** Holds the focus in the window and in the widgets, and makes the rest of the page inert. Gives the function that ends it. */
const holdFocus = (element: HTMLElement) => {
  let widgets: HTMLElement[] = []
  /** A menu in the window moves the focus itself. When it does not, the page behind cannot get it: that is inert. */
  const isInMenu = ({ target }: KeyboardEvent) => target instanceof Element && element.contains(target)
    && target.closest('dialog, [role=dialog], [role=alertdialog]') !== element
  const isTab = (event: KeyboardEvent) => event.key === 'Tab' && !isInMenu(event)
  const trap = createFocusTrap(element, {
    isKeyForward: (event) => isTab(event) && !event.shiftKey,
    isKeyBackward: (event) => isTab(event) && event.shiftKey,
    initialFocus: () => element.contains(document.activeElement) ? undefined : element.querySelector<HTMLElement>('[autofocus]') ?? undefined,
    // The content can still be loading
    fallbackFocus: element,
    delayInitialFocus: false,
    isolateSubtrees: 'inert',
    allowOutsideClick: true,
    escapeDeactivates: false,
    // It knows only the element that had the focus, and that is gone when another surface was replaced
    returnFocusOnDeactivate: false
  })
  const letWidgetsIn = () => {
    const found = findWidgets()
    if (found.length === widgets.length && found.every((widget) => widgets.includes(widget))) return
    widgets = found
    trap.updateContainerElements([element, ...widgets])
  }
  trap.activate()
  // After the window has the focus. Before that, a widget would get it while the content is loading.
  letWidgetsIn()
  // Many come later than the window
  const observer = new MutationObserver(letWidgetsIn)
  observer.observe(document.body, { childList: true })
  const stop = watch(isActive, (is) => is ? trap.unpause() : trap.pause(), { immediate: true })
  return () => {
    stop()
    observer.disconnect()
    trap.deactivate()
  }
}

/** The page behind does not scroll. It keeps its place when its scrollbar goes, so that nothing jumps. */
const lockPage = (element: HTMLElement) => {
  const { clientWidth, style } = document.documentElement
  if (!document.querySelector('[data-locks-page]')) style.setProperty('--scrollbar', `${innerWidth - clientWidth}px`)
  element.setAttribute('data-locks-page', '')
  return () => element.removeAttribute('data-locks-page')
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || event.defaultPrevented || !isTop.value) return
  // In a widget the key belongs to the widget
  if (findWidgets().some((widget) => event.target instanceof Node && widget.contains(event.target))) return
  event.preventDefault()
  emit('dismiss')
}

watch([box, open], async ([element, isOpen], _before, onCleanup) => {
  if (!element || !isOpen) return
  const undo: (() => void)[] = []
  onCleanup(() => {
    // On `body` it is there because of a click on the backdrop: the page behind cannot have it
    const hadFocus = element.contains(document.activeElement) || document.activeElement === document.body
    for (const step of undo.splice(0)) step()
    if (hadFocus && opener.value instanceof HTMLElement) opener.value.focus()
  })
  // A kept dialog is hidden until the page has rendered, and nothing in it can get the focus
  await nextTick()
  if (!open.value || !element.isConnected) return
  document.addEventListener('keydown', onKeydown)
  undo.push(() => document.removeEventListener('keydown', onKeydown))
  undo.push(lockPage(element))
  undo.push(holdFocus(element))
}, { flush: 'post', immediate: true })

/** A click has to begin on the backdrop too, so a selection that begins in the window and ends outside does not count. */
let hasBegunOutside = false
const onPointerdown = ({ target, currentTarget }: PointerEvent) => {
  hasBegunOutside = target === currentTarget
}
const onClick = () => {
  if (hasBegunOutside && closedby === 'any') emit('dismiss')
}
</script>

<template>
  <!-- One root element for the transition. A widget is not in it, so a click there is none on the backdrop. -->
  <!-- The server hides a closed surface with a style, and the browser shows it again on the root element only -->
  <div class="backdrop fixed inset-0 z-10 bg-neutral-950/40" :style @pointerdown="onPointerdown" @click.self="onClick">
    <!-- Without `aria-modal`, which hides the widgets from a screen reader too. The rest of the page is inert. -->
    <div
      ref="box" role="dialog" tabindex="-1" :aria-label="title" v-bind="rest"
      class="box absolute overflow-y-auto bg-white text-neutral-700 shadow-xl dark:bg-neutral-900 dark:text-neutral-300 dark:ring-1 dark:ring-white/10"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.backdrop.surface-enter-active, .backdrop.surface-leave-active, .box { transition: opacity 200ms, translate 200ms; }
.backdrop.surface-enter-active { transition: opacity 300ms ease-out; }
.backdrop.surface-enter-from, .backdrop.surface-leave-to { opacity: 0; }
.backdrop:is(.surface-enter-from, .surface-leave-to) .box { translate: var(--surface-from, 0 1rem); }
:global(html:has([data-locks-page])) { overflow: hidden; padding-right: var(--scrollbar, 0); }
@media (prefers-reduced-motion: reduce) {
  .backdrop.surface-enter-active, .backdrop.surface-leave-active, .box { transition-duration: 1ms; }
}
</style>
