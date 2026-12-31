# Presentations

A presentation is the component that stands around a surface: its window, its backdrop and its place on the
screen. The package ships none, because it has no styles and renders no element of its own
([DEC-0007](decisions/0007-presentation-contract.md)). Copy the ones below and change them as you like.

Each of them has a page in the playground, where you can open it: `pnpm playground`. The classes are those of UnoCSS
with `presetWind4`, which has the names of Tailwind CSS 4. Those with `dark:` are for a dark page, and an app without
one can leave them out.

| Type                              | For                                        | Role            |
|-----------------------------------|--------------------------------------------|-----------------|
| [Adaptive](#adaptive)             | Any form. The default                      | `dialog`        |
| [Modal](#modal)                   | Something that has to be done first        | `dialog`        |
| [Alert](#alert)                   | A question before something is gone        | `alertdialog`   |
| [Panel](#panel)                   | Something long, such as filters on a phone | `dialog`        |
| [Side panel](#side-panel)         | Something to read beside the page          | `dialog`        |
| [Banner](#banner)                 | A message that can wait                    | `complementary` |
| [Toast](#toast)                   | A message that leaves by itself            | `log`           |
| [Popover dialog](#popover-dialog) | Something at an element, such as a cart    | `dialog`        |
| [Mega menu](#mega-menu)           | The navigation of a shop                   | `navigation`    |
| [Tooltip](#tooltip)               | A hint for a control                       | `tooltip`       |
| [None](#none)                     | A surface with a window of its own         | Yours           |

The first four are modal: the page behind waits until they close.

## Use them

Copy the types that you need, with `BaseDialog.vue` for the modal ones and `useAtElement.ts` for those at an element.
Then give each type a name:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt'],
  hoverboard: {
    presentations: {
      adaptive: 'AppAdaptive',
      modal: 'AppModal',
      alert: 'AppAlert',
      panel: 'AppPanel',
      sidePanel: 'AppSidePanel',
      banner: 'AppBanner',
      toast: 'AppToast',
      popover: 'AppPopover',
      megaMenu: 'AppMegaMenu',
      tooltip: 'AppTooltip'
    }
  }
})
```

A surface chooses one by its name, and gives it props:

```ts
const addressForm = defineSurface(AddressForm, {
  presentation: 'modal',
  presentationProps: { title: 'Delivery address' }
})
```

Without Nuxt, give the components themselves to `createHoverboard({ presentations: { modal: AppModal } })`. Then add
the imports that Nuxt does for you: the components and functions that you copied, `useSurfaceContext` from
`vue-hoverboard`, and the rest from `vue`.

## What the modal ones share

Adaptive, modal, alert and panel are made of one component, `BaseDialog.vue`.

- **Element:** `<dialog>`, opened with `showModal()`. The browser puts it above everything else.
- **Name:** the prop `title` is what a screen reader calls it. ARIA asks for a name for every dialog, so the prop is required: Vue
  warns in development about a surface without one. Nobody has to see the name. Only the panel shows it as its heading.
- **Focus:** goes to the first field, or to the element with `autofocus`. It stays inside, and returns to the element that
  had it before.
- **Keys:** `Tab` and `Shift+Tab` move inside. `Escape` dismisses the surface, and the result has the reason `user`.
- **The page behind:** nobody can click it, and it does not scroll. It does not jump when its scrollbar goes.
- **A click outside** dismisses the surface, in browsers that know the attribute `closedby`.
- **A widget of somebody else**, such as a cookie banner or a chat, is behind it too: nobody can use it while the window is
  open. Do you have one? Then take [the other window](#widgets-of-somebody-else).
- **In the HTML of the server** it is visible, but not modal. It becomes modal when the page has hydrated.
- **The transition** has the classes of `<Transition name="surface">`, which the package puts on the root element. Set
  `--surface-from` to say where the window comes from.

[`BaseDialog.vue`](../playground/base/app/components/BaseDialog.vue)

```vue
<script setup lang="ts">
/** What each modal and panel here is made of: the element of the browser, which holds the focus and knows Escape. */
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useSurfaceContext()
const dialog = useTemplateRef('dialog')
/** In the HTML of the server it is visible, but not modal yet. */
const openAtFirst = open.value

const show = (element: HTMLDialogElement) => {
  element.removeAttribute('open')
  // After that and before `showModal()`: reading it lays out the page. Without that, Safari loses the focus.
  const { clientWidth, style } = document.documentElement
  // The scrollbar goes while a modal is open. The page keeps its place, so that nothing jumps.
  if (!document.querySelector('dialog:modal')) style.setProperty('--scrollbar', `${innerWidth - clientWidth}px`)
  element.showModal()
}

/** Gives the page back at once, and stays visible for the leave transition. */
const leave = (element: HTMLDialogElement) => {
  // On `body` it is somewhere in the browser itself, such as the address bar: the page behind a modal cannot have it
  const hadFocus = element.contains(document.activeElement) || document.activeElement === document.body
  element.close()
  element.setAttribute('open', '')
  if (hadFocus && opener.value instanceof HTMLElement) opener.value.focus()
}

watch([dialog, open], async ([element, isOpen], [, wasOpen]) => {
  if (!element) return
  if (!isOpen) {
    if (wasOpen) leave(element)
    return
  }
  // A kept dialog is hidden until the page has rendered, and nothing in it can get the focus
  await nextTick()
  if (open.value) show(element)
}, { flush: 'post', immediate: true })

const onCancel = (event: Event) => {
  // A file input in the content has such an event too
  if (event.target !== dialog.value) return
  event.preventDefault()
  emit('dismiss')
}

/** A `<form method="dialog">` in the content closes the element without the event `cancel`. */
const onClose = () => {
  if (open.value && !dialog.value?.open) emit('dismiss')
}
</script>

<template>
  <!-- `closedby` lets a click outside cancel it, in browsers that know the attribute -->
  <dialog
    ref="dialog" :open="openAtFirst" :aria-label="title" closedby="any"
    class="fixed z-10 overflow-y-auto bg-white text-neutral-700 shadow-xl dark:bg-neutral-900 dark:text-neutral-300 dark:ring-1 dark:ring-white/10" @cancel="onCancel" @close="onClose"
  >
    <slot />
  </dialog>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: var(--surface-from, 0 1rem); }
dialog { --dim: rgb(10 10 10 / 40%); }
dialog::backdrop { background-color: var(--dim); transition: background-color 300ms ease-out; }
@starting-style {
  dialog::backdrop { background-color: transparent; }
}
/* The backdrop goes at once when the element closes. Its color stays as a shadow, which fades with the dialog. */
dialog.surface-leave-active { box-shadow: 0 0 0 100vmax var(--dim); }
/* The page behind does not scroll */
:global(html:has(dialog:modal)) { overflow: hidden; padding-right: var(--scrollbar, 0); }
@media (prefers-reduced-motion: reduce) {
  .surface-enter-active, .surface-leave-active, dialog::backdrop { transition-duration: 1ms; }
}
</style>
```

## What a presentation gets

Its props are `presentationProps`: those of `defineSurface()`, of its `<SurfaceHost>` and of `open()`,
[merged](../README.md#in-the-page). Its slot is the content, and it emits `dismiss` when the user wants to close it. Everything
else comes from `useSurfaceContext()`, also for any component inside the content. All but the functions are refs.

Name each prop in `defineProps()`, also one that only goes on to an element inside. TypeScript knows it from there, and
[a wrong one is an error](../README.md#presentations). A presentation can open a surface itself. Only when it passes that one to
`defineExpose()`, it has to give it a type: `const help: Surface = defineSurface(HelpText)`.

| Name             | What it is                                                                                                                                    |
|------------------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| `open`           | False from the start of the leave transition                                                                                                  |
| `isTop`          | It is the next one that `closeTop()` closes. Escape is only for this one                                                                      |
| `isActive`       | Nothing is open above it, except what is inside. For a focus trap of your own. The browser and most libraries know it themselves              |
| `isLoading`      | The content is not there yet. Only with `whileLoading`                                                                                        |
| `presentation`   | The name that the surface opened with                                                                                                         |
| `level`          | A number for the `z-index`, higher than that of everything that was open before                                                               |
| `opener`         | The element that had the focus before, or the clicked button that Safari gives none. Read it when the surface closes, and give the focus back |
| `anchor`         | The element that the surface stands at, or null                                                                                               |
| `resolve(value)` | Closes the surface with an answer                                                                                                             |
| `dismiss()`      | Closes it with the reason `user`                                                                                                              |

Outside of a surface it throws. A window that also stands in a page as a plain component asks with
[`{ optional: true }`](../README.md#in-the-page), and gets `undefined` there.

## Adaptive

What stands around every surface that names no presentation. It is one component whose CSS follows the width of the
screen, also while it is open: a sheet at the bottom of a narrow screen, and a modal in the middle of a wide one.

| Element                       | Role     | Focus                                   | Keys                         |
|-------------------------------|----------|-----------------------------------------|------------------------------|
| `<dialog>` with `showModal()` | `dialog` | Starts at the first field, stays inside | `Tab`, `Shift+Tab`, `Escape` |

[`AppAdaptive.vue`](../playground/base/app/components/AppAdaptive.vue)

```vue
<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
</script>

<template>
  <!-- A sheet at the bottom of a narrow screen, and a modal in the middle of a wide one -->
  <BaseDialog :title class="inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] max-w-none w-full rounded-t-lg [--surface-from:0_100%] lg:inset-0 lg:m-auto lg:h-fit lg:w-140 lg:rounded-lg lg:[--surface-from:0_1rem]">
    <slot />
  </BaseDialog>
</template>
```

## Modal

In the middle of the screen, for something that has to be done first.

| Element                       | Role     | Focus                                   | Keys                         |
|-------------------------------|----------|-----------------------------------------|------------------------------|
| `<dialog>` with `showModal()` | `dialog` | Starts at the first field, stays inside | `Tab`, `Shift+Tab`, `Escape` |

[`AppModal.vue`](../playground/base/app/components/AppModal.vue)

```vue
<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
</script>

<template>
  <BaseDialog :title class="inset-0 m-auto h-fit max-h-[90dvh] w-140 max-w-[calc(100vw-2rem)] rounded-lg">
    <slot />
  </BaseDialog>
</template>
```

## Alert

A question that wants an answer before something is gone. A click outside is no answer, so it does nothing.

| Element                       | Role          | Focus                                   | Keys                                            |
|-------------------------------|---------------|-----------------------------------------|-------------------------------------------------|
| `<dialog>` with `showModal()` | `alertdialog` | Starts at the safe answer, stays inside | `Tab`, `Shift+Tab`, `Escape` is the safe answer |

- Put `autofocus` on the button with the safe answer.
- `describedBy` is the id of the text that says what happens. A screen reader reads it at once.

[`AppAlert.vue`](../playground/base/app/components/AppAlert.vue)

```vue
<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
  /** The id of the text in the content that says what happens. A screen reader reads it at once. */
  describedBy?: string
}>()
</script>

<template>
  <!-- A question that wants an answer: a click outside is none -->
  <BaseDialog
    :title role="alertdialog" closedby="closerequest" :aria-describedby="describedBy"
    class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-lg"
  >
    <slot />
  </BaseDialog>
</template>
```

## Panel

A modal at the side of the screen, for something long. Its header and its footer stay, and what is between them scrolls.

| Element                       | Role     | Focus                                   | Keys                         |
|-------------------------------|----------|-----------------------------------------|------------------------------|
| `<dialog>` with `showModal()` | `dialog` | Starts at the first field, stays inside | `Tab`, `Shift+Tab`, `Escape` |

- `title` is the heading too, so the content has none of its own.
- `position` is `right`, `left` or `bottom`, and `size` is `sm`, `md` or `lg`. Each can be another one from the breakpoint `lg`
  on, such as `position: { base: 'bottom', lg: 'right' }`. The CSS chooses, so an open panel changes with the width.
- **The footer** is a `<footer>` in the content. There its button is still in the form that it sends.
- **The close button** is the last one in the HTML, so that the focus starts in the content.

[`AppPanel.vue`](../playground/base/app/components/AppPanel.vue)

```vue
<script setup lang="ts">
type Position = 'left' | 'right' | 'bottom'
type Size = 'sm' | 'md' | 'lg'
/** The same at every width, or another one from the breakpoint `lg` on. */
type ByWidth<Name extends string> = Name | { base: Name, lg: Name }

const { position = 'right', size = 'md' } = defineProps<{
  /** The heading, and the name of the dialog for a screen reader. */
  title: string
  /** The side of the screen that it stands at. */
  position?: ByWidth<Position>
  /** How wide it is at a side, and how high it can get at the bottom. */
  size?: ByWidth<Size>
}>()
const { dismiss } = useSurfaceContext()

// Whole classes, because UnoCSS looks for them in the text of this file. The CSS knows the width, and nothing here does.
const POSITIONS = {
  base: {
    left: 'inset-y-0 left-0 right-auto h-dvh max-h-none max-w-[var(--width)] [--surface-from:-100%_0]',
    right: 'inset-y-0 left-auto right-0 h-dvh max-h-none max-w-[var(--width)] [--surface-from:100%_0]',
    bottom: 'inset-x-0 bottom-0 top-auto h-auto max-h-[var(--height)] max-w-none rounded-t-lg [--surface-from:0_100%]'
  },
  lg: {
    left: 'lg:inset-y-0 lg:left-0 lg:right-auto lg:h-dvh lg:max-h-none lg:max-w-[var(--width)] lg:rounded-none lg:[--surface-from:-100%_0]',
    right: 'lg:inset-y-0 lg:left-auto lg:right-0 lg:h-dvh lg:max-h-none lg:max-w-[var(--width)] lg:rounded-none lg:[--surface-from:100%_0]',
    bottom: 'lg:inset-x-0 lg:bottom-0 lg:top-auto lg:h-auto lg:max-h-[var(--height)] lg:max-w-none lg:rounded-t-lg lg:[--surface-from:0_100%]'
  }
}
const SIZES = {
  base: {
    sm: '[--height:50dvh] [--width:18rem]',
    md: '[--height:90dvh] [--width:22.5rem]',
    lg: '[--height:100dvh] [--width:32rem]'
  },
  lg: {
    sm: 'lg:[--height:50dvh] lg:[--width:18rem]',
    md: 'lg:[--height:90dvh] lg:[--width:22.5rem]',
    lg: 'lg:[--height:100dvh] lg:[--width:32rem]'
  }
}
const classesOf = <Name extends string>(names: ByWidth<Name>, { base, lg }: Record<'base' | 'lg', Record<Name, string>>) =>
  typeof names === 'string' ? base[names] : [base[names.base], lg[names.lg]]
</script>

<template>
  <BaseDialog :title class="m-0 w-full" :class="[classesOf(position, POSITIONS), classesOf(size, SIZES)]">
    <!-- The dialog itself scrolls: the browser would give the focus to an element inside that does -->
    <div class="grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[3.5rem_1fr] min-h-full">
      <h2 class="sticky top-0 z-1 col-span-2 col-start-1 row-span-2 row-start-1 h-14 truncate border-b border-neutral-200 bg-white pl-6 pr-14 text-xl font-semibold leading-14 dark:border-neutral-800 dark:bg-neutral-900">
        {{ title }}
      </h2>
      <!-- A `<footer>` in the content stays at the bottom. It is still a part of its form there, so its button can send it. -->
      <div class="col-span-2 col-start-1 row-start-2 [&_footer]:sticky [&_footer]:bottom-0 [&_footer]:border-t [&_footer]:border-neutral-200 [&_footer]:bg-white dark:[&_footer]:border-neutral-800 dark:[&_footer]:bg-neutral-900">
        <slot />
      </div>
      <!-- The last one in the HTML, so that the focus starts in the content -->
      <button type="button" aria-label="Close" class="sticky top-2 z-1 col-start-2 row-span-2 row-start-1 mr-3 mt-2 size-10 cursor-pointer rounded-md text-2xl leading-none hover:bg-neutral-100 dark:hover:bg-neutral-800" @click="dismiss">
        &times;
      </button>
    </div>
  </BaseDialog>
</template>
```

## Side panel

Something to read beside the page, such as help. It is not modal: the page stays bright, scrolls and can be used.

| Element                  | Role     | Focus                                    | Keys                                |
|--------------------------|----------|------------------------------------------|-------------------------------------|
| `<dialog>` with `show()` | `dialog` | Goes to the first control, and can leave | `Escape`, while the focus is inside |

- `title` is what a screen reader calls it.
- On closing, the focus returns to the button only when it is still inside. Somebody who types on the page is not
  interrupted.

[`AppSidePanel.vue`](../playground/base/app/components/AppSidePanel.vue)

```vue
<script setup lang="ts">
/** Stands beside the page, which stays usable: the focus moves in, and can leave. */
defineProps<{
  /** The name of the panel for a screen reader. */
  title: string
}>()
defineEmits<{ dismiss: [] }>()
const { open, opener, level, isTop } = useSurfaceContext()
const panel = useTemplateRef('panel')

watch([panel, open], async ([element, isOpen]) => {
  if (!element) return
  if (!isOpen) {
    if (element.contains(document.activeElement) && opener.value instanceof HTMLElement) opener.value.focus()
    return
  }
  // A kept panel is hidden until the page has rendered, and nothing in it can get the focus
  await nextTick()
  if (!open.value) return
  // It still has the attribute from the last time, and then `show()` does not move the focus
  element.removeAttribute('open')
  element.show()
}, { flush: 'post', immediate: true })
</script>

<template>
  <!-- Escape dismisses it only while the focus is inside: on the page the key belongs to the page -->
  <dialog
    ref="panel" :aria-label="title" :style="{ zIndex: 10 + level }"
    class="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none max-w-80 w-full overflow-y-auto border-l border-neutral-200 bg-white text-neutral-700 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
    @keydown.esc="isTop && !$event.defaultPrevented && $emit('dismiss')"
  >
    <slot />
  </dialog>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: 100% 0; }
@media (prefers-reduced-motion: reduce) {
  .surface-enter-active, .surface-leave-active { transition-duration: 1ms; }
}
</style>
```

## Banner

A message that waits until somebody has time for it, such as an offer.

| Element                | Role            | Focus             | Keys |
|------------------------|-----------------|-------------------|------|
| `<aside>` with a label | `complementary` | Stays on the page | None |

Open it with two options, so that it stays until somebody closes it:

```ts
const offer = defineSurface(SpringOffer, {
  presentation: 'banner',
  presentationProps: { title: 'Spring sale' },
  mode: 'detached',
  closeOnNavigation: false
})
```

- `mode: 'detached'` keeps it outside the order of the others. A modal that opens later stands above it, and
  `closeTop()` closes that modal and not the banner.
- `closeOnNavigation: false` keeps it on every page.
- `closeAll()` closes it too.

[`AppBanner.vue`](../playground/base/app/components/AppBanner.vue)

```vue
<script setup lang="ts">
/** A part of the page and no dialog: it never takes the focus. */
defineProps<{
  /** The name of the banner for a screen reader. */
  title: string
}>()
const { level } = useSurfaceContext()
</script>

<template>
  <aside :aria-label="title" :style="{ zIndex: 10 + level }" class="fixed inset-x-0 bottom-0 border-t border-emerald-800 bg-emerald-950 text-white shadow-xl">
    <slot />
  </aside>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: 0 100%; }
@media (prefers-reduced-motion: reduce) {
  .surface-enter-active, .surface-leave-active { transition-duration: 1ms; }
}
</style>
```

## Toast

A message that nobody has to answer, such as "Your changes are saved". Several share one place and leave by themselves.

| Element                                        | Role  | Focus             | Keys |
|------------------------------------------------|-------|-------------------|------|
| `<div>` in a region that is always in the page | `log` | Stays on the page | None |

It is one surface with a name, and any code of the app opens it:

```ts
// In surfaces.ts. Not lazy: a message about a lost connection could not load its code
export const toast = defineSurface(ToastText, { presentation: 'toast', mode: 'detached', closeOnNavigation: false })

void toast.open({ text: 'Your changes are saved' })

const { status } = await toast.open({ text: 'Invoice is deleted', action: 'Undo' }, { presentationProps: { seconds: 10 } })
if (status === 'resolved') restore()
```

- **Three stand there at once.** The next ones wait until a place is free.
- **The time stops** while the mouse or the focus is on the toast, while the tab is in the background, and while a modal dialog
  is open. After that the toast gets its whole time again. With `seconds: 0` it stays until somebody closes it.
- **Behind a modal dialog it waits,** because nobody could hear it there. What happens in a dialog has to be said in it.
- **The end of the time is `dismissed`,** the same as a click on "Close". Only the button of the toast gives `resolved`.
- **An error that somebody has to deal with is no toast.** It would be gone before they have read it.

Why it is made like that is in [DEC-0012](decisions/0012-toasts.md).

[`AppToast.vue`](../playground/base/app/components/AppToast.vue)

```vue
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
```

The place stands once in the app, such as in `app.vue`, outside of the page. A screen reader reads out what comes into a region
that it knows already, so the region is there before the first message:

[`AppToasts.vue`](../playground/base/app/components/AppToasts.vue)

```vue
<template>
  <!-- Always in the page: a screen reader reads out what comes into a region that it knows already -->
  <div role="log" aria-live="polite" aria-label="Messages" class="pointer-events-none fixed bottom-4 right-4 z-100 max-w-[calc(100vw-2rem)] w-88 flex flex-col gap-2">
    <SurfaceHost :surface="toast" />
  </div>
</template>
```

[`ToastText.vue`](../playground/base/app/components/ToastText.vue)

```vue
<script setup lang="ts">
defineProps<{
  text: string
  /** A button that answers, such as "Undo". */
  action?: string
}>()
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <div class="flex items-center gap-4 py-2 pl-4 pr-2">
    <p class="grow py-1">
      {{ text }}
    </p>
    <button v-if="action" class="cursor-pointer rounded px-2 py-1 font-medium underline" type="button" @click="$emit('resolve')">
      {{ action }}
    </button>
    <button class="cursor-pointer rounded px-2 py-1" type="button" aria-label="Close the message" @click="$emit('dismiss')">
      ✕
    </button>
  </div>
</template>
```

## What those at an element share

Popover dialog, mega menu and tooltip get the element from the option `anchor`. The package closes them when that element
goes, and the presentation finds the place. These three functions do the rest. In a Nuxt app the file belongs in
`app/composables`.

- **The place** comes from CSS: `position-area` says on which side, and `position-try-fallbacks` where to go when there is no
  room. Chrome 137, Firefox 147 and Safari 26 know all of it. For older browsers take a library.
- **Above everything else:** a popover is in the top layer, so no `overflow` cuts it off, also in a modal.
- **A click outside** dismisses the surface. A click on the anchor does not, because the button there has a click of its
  own. Without that, the button would close the surface and open it again. A finger that scrolls the page is no click.
- **Escape** goes to the top surface only, and never further to a modal around it.

[`useAtElement.ts`](../playground/base/app/composables/useAtElement.ts)

```ts
/** What the presentations at an element share. Each function belongs in the `setup` of a presentation. */
import type { Ref } from 'vue'

type Root = Readonly<Ref<HTMLElement | null>>

/** Shows a popover at the anchor of its surface, above everything else. Its CSS says on which side. */
export const usePopover = (root: Root) => {
  const { open, anchor } = useSurfaceContext()
  watch([root, open], async ([element, isOpen]) => {
    if (!element || !isOpen) return
    // A kept surface is hidden until the page has rendered, and nothing in it can get the focus
    await nextTick()
    if (!open.value) return
    // It stays a popover for the leave transition, and a kept one also after that
    if (element.matches(':popover-open')) element.hidePopover()
    element.showPopover({ source: anchor.value instanceof HTMLElement ? anchor.value : undefined })
  }, { flush: 'post', immediate: true })
}

/**
 * Dismisses the surface with Escape and with a click outside. A click on the anchor is left to the page. The click has
 * to begin and to end outside, so neither a finger that scrolls the page nor a selection that begins inside counts.
 */
export const useClickAway = (root: Root, dismiss: () => void) => {
  const { open, isTop, anchor } = useSurfaceContext()
  onMounted(() => watch(open, (isOpen, _wasOpen, onCleanup) => {
    if (!isOpen) return
    const listening = new AbortController()
    onCleanup(() => listening.abort())
    const isOutside = ({ target }: Event) => !(target instanceof Node && (root.value?.contains(target) || anchor.value?.contains(target)))
    let hasBegunOutside = false
    document.addEventListener('pointerdown', (event) => {
      hasBegunOutside = isOutside(event)
    }, listening)
    // It does not come when the browser takes the finger for scrolling
    document.addEventListener('pointerup', (event) => {
      if (isTop.value && hasBegunOutside && isOutside(event)) dismiss()
    }, listening)
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !isTop.value) return
      // Otherwise the browser would also close a modal around it
      event.preventDefault()
      dismiss()
    }, listening)
  }, { immediate: true }))
}

/** Gives the focus back on closing, but only when it is still inside. */
export const useFocusReturn = (root: Root) => {
  const { open, opener } = useSurfaceContext()
  watch(open, (isOpen) => {
    if (!isOpen && root.value?.contains(document.activeElement) && opener.value instanceof HTMLElement) opener.value.focus()
  }, { flush: 'post' })
}
```

## Popover dialog

A dialog at an element, such as a cart or a quick shop. The page stays usable.

| Element            | Role     | Focus                                    | Keys     |
|--------------------|----------|------------------------------------------|----------|
| `<dialog popover>` | `dialog` | Goes to the first control, and can leave | `Escape` |

The anchor can be known from the start, or come with the click:

```ts
const cart = defineSurface(MiniCart, {
  presentation: { base: 'panel', lg: 'popover' },
  presentationProps: { title: 'Your cart' },
  anchor: cartButton
})
const toggleCart = () => cart.isOpen ? cart.close() : cart.open({ items })

const shop = defineSurface(QuickShop, { presentation: 'popover', presentationProps: { title: 'Quick shop' } })
const onClick = (event: MouseEvent) => shop.open({ product }, { anchor: event.currentTarget })
```

The cart is a modal panel on a narrow screen, where there is no room beside a button. These are two components, because one
holds the focus and the other does not.

[`AppPopover.vue`](../playground/base/app/components/AppPopover.vue)

```vue
<script setup lang="ts">
/** A dialog at an element. The page stays usable: the focus moves in, and can leave. */
defineProps<{
  /** The name of the dialog for a screen reader. */
  title: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { anchor } = useSurfaceContext()
const popover = useTemplateRef('popover')
usePopover(popover)
useClickAway(popover, () => emit('dismiss'))
useFocusReturn(popover)
</script>

<template>
  <dialog
    ref="popover" popover="manual" :aria-label="title" :class="{ 'at-anchor': anchor }"
    class="max-h-[80dvh] w-80 overflow-y-auto border border-neutral-200 rounded-lg bg-white p-0 text-neutral-700 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
  >
    <slot />
  </dialog>
</template>

<style scoped>
/* Below the anchor, with the ends in one line. On the other side when there is no room. */
.at-anchor { position-area: block-end span-inline-start; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; margin: 0.5rem 0; }
.surface-enter-active, .surface-leave-active { transition: opacity 150ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
</style>
```

## Mega menu

The navigation of a shop, below its button.

| Element              | Role         | Focus                                        | Keys     |
|----------------------|--------------|----------------------------------------------|----------|
| `<nav>` with a label | `navigation` | Stays on the button, and the links come next | `Escape` |

- It has no role `menu`. That one is for the commands of an app, and promises other keys.
- The button has `aria-expanded`, and `aria-controls` with the id of the menu.
- Put a `<SurfaceHost keep-mounted>` right after the button. Then the links are in the HTML of the server, where a search
  engine reads them, and `Tab` goes from the button to them.
- When the same menu is a modal panel on a phone, that panel is a second surface.

```vue-html
<button ref="button" :aria-expanded="menu.isOpen" :aria-controls="id" @click="toggle">Shop</button>
<SurfaceHost :surface="menu" keep-mounted />
```

[`AppMegaMenu.vue`](../playground/base/app/components/AppMegaMenu.vue)

```vue
<script setup lang="ts">
/** The links below their button. They are navigation, so they have no role `menu`, and the focus stays on the button. */
defineProps<{
  /** The name of the navigation for a screen reader. */
  title: string
  /** For `aria-controls` of its button. */
  id?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const nav = useTemplateRef('nav')
useClickAway(nav, () => emit('dismiss'))
useFocusReturn(nav)
</script>

<template>
  <!-- Its host stands in the header, so it needs no anchor for its place -->
  <nav :id ref="nav" :aria-label="title" class="absolute inset-x-0 top-full z-10 border border-neutral-200 rounded-b-lg bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
    <slot />
  </nav>
</template>

<style scoped>
.surface-enter-active { transition: opacity 300ms ease; }
.surface-leave-active { transition: opacity 300ms ease, z-index 0s 300ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
/*
 * When the next menu comes, this one goes below it at once and leaves when that one is solid. So there is no empty moment
 * between them. The delay of `z-index` above holds it there when the next one has arrived and this rule ends.
 */
body:has(nav.surface-enter-active) .surface-leave-active { z-index: 9; transition: opacity 150ms ease 300ms; }
</style>
```

### A row of entries

In the header of a shop each entry is a link to its category, and the mouse opens its menu when it stands over it. A finger and the
keyboard cannot do that, so a button next to the link opens the menu too.

[`ShopHeaderEntry.vue`](../playground/base/app/components/ShopHeaderEntry.vue)

```vue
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
```

- **The menu is inside of the entry,** so the mouse does not leave the entry on the way to the menu.
- **It opens after 100 ms,** so a mouse that only passes by opens nothing. **It closes after 200 ms,** and until then the next entry
  has opened. The old menu stays below the new one until that covers it, so there is no empty moment.
- **A link closes the menu itself,** with the event `resolve`. `closeOnNavigation` looks at the path only, so a link with another query
  would leave the menu open.
- **When the focus leaves the entry,** the menu closes. It would cover what has the focus then.

The header has the name of the open menu. That is one name, so there is one menu, and the header can have a background while there is one.
On a narrow screen the same links are in a modal panel, which is a second surface.

[`ShopHeader.vue`](../playground/base/app/components/ShopHeader.vue)

```vue
<script setup lang="ts">
/** The header of a shop: a row of entries, and on a narrow screen one button for all of them. */
import { LazyShopMenu } from '#components'
import type { SurfaceResult } from 'vue-hoverboard'
import type { Category } from '../categories'

defineProps<{ categories: Category[] }>()
defineEmits<{ result: [result: SurfaceResult] }>()
/** The entry whose menu is open. There is one name, so there is one menu. */
const current = ref<string>()
const setOpen = (title: string, isOpen: boolean) => {
  if (isOpen) current.value = title
  // Another one can be open already
  else if (current.value === title) current.value = undefined
}
// A modal holds the focus and a menu does not, so these are two surfaces
const all = defineSurface(LazyShopMenu, { presentation: 'panel', presentationProps: { title: 'Menu', position: 'left' } })
</script>

<template>
  <header class="relative flex items-center rounded-t-md px-3 transition-colors" :class="current ? 'bg-page text-strong' : 'text-white'">
    <strong class="px-3 py-4 text-inherit">Shop</strong>
    <nav aria-label="Shop" class="hidden lg:block">
      <ul class="flex">
        <ShopHeaderEntry
          v-for="category in categories" :key="category.title" :category :open="current === category.title"
          @update:open="setOpen(category.title, $event)" @result="$emit('result', $event)"
        />
      </ul>
    </nav>
    <button type="button" class="ml-auto cursor-pointer p-3 lg:hidden" aria-haspopup="dialog" @click="all.open({ categories })">
      Menu
    </button>
    <SurfaceHost :surface="all" @result="$emit('result', $event)" />
  </header>
</template>
```

### A large menu

A kept menu is in the HTML of each page, and it hydrates together with the page. Its links can wait until the menu opens. A click that
comes before their code is one on a plain link, which loads the page.

[`CategoryMenu.vue`](../playground/base/app/components/CategoryMenu.vue)

```vue
<script setup lang="ts">
/** The links are in the HTML of the server. Their code and their hydration wait until the menu opens. */
import { LazyCategoryLinks } from '#components'
import type { Category } from '../categories'

defineProps<{ category: Category }>()
defineEmits<{ resolve: [title: string], dismiss: [] }>()
const { open } = useSurfaceContext()
// Not `open` itself in `hydrate`: Vue would update the links with it, and that ends the waiting
const hasOpened = new Promise<void>((resolve) => watch(open, (isOpen) => { if (isOpen) resolve() }, { immediate: true }))
const CategoryLinks = defineAsyncComponent({
  loader: () => Promise.resolve(LazyCategoryLinks),
  hydrate: (hydrate) => { hasOpened.then(hydrate) }
})
</script>

<template>
  <CategoryLinks :category @resolve="$emit('resolve', $event)" />
</template>
```

- **What waits has to be inside of the content,** as here. A component that `defineSurface()` gets itself hydrates with the page, also when
  it asks for something else. With `presentation: false` it needs an element around it too.
- **New props end the waiting,** and Vue makes the links anew. So give it the same object each time, and not one that the template makes.
- **Do not wait until somebody touches a link,** as `hydrate-on-interaction` of Nuxt does. A finger touches a link and clicks it at once, so
  its first click loads the page. `hydrate-when` of Nuxt takes the links out of the page until their code is there.
- **Without Nuxt,** take `defineAsyncComponent(() => import('./CategoryLinks.vue'))` in place of `LazyCategoryLinks`.

## Tooltip

A hint for a control. It shows for the mouse and for the keyboard.

| Element         | Role      | Focus               | Keys                                            |
|-----------------|-----------|---------------------|-------------------------------------------------|
| `<div popover>` | `tooltip` | Stays on the button | `Escape` closes the hint, and nothing around it |

- `mode: 'detached'` keeps it outside the order, so a modal below it stays the top one.
- The button names the hint with `aria-describedby`. A hint is no place for a link or a button: nobody can get there with the
  keyboard.
- When to show it is up to the app. `InfoTip.vue` is a button that does it.

[`AppTooltip.vue`](../playground/base/app/components/AppTooltip.vue)

```vue
<script setup lang="ts">
/** A hint for its anchor, which names it with `aria-describedby`. It never takes the focus. */
defineProps<{
  /** The one that `aria-describedby` names. */
  id?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, anchor } = useSurfaceContext()
const tip = useTemplateRef('tip')
usePopover(tip)

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !open.value) return
  event.preventDefault()
  emit('dismiss')
}
// In the capture phase, so before the surface around it, which leaves a key alone that somebody has used
onMounted(() => document.addEventListener('keydown', onKeydown, true))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown, true))
</script>

<template>
  <!-- The space around the box belongs to it, so that the mouse can go there from the anchor -->
  <div :id ref="tip" popover="manual" role="tooltip" :class="{ 'at-anchor': anchor }" class="max-w-60 border-0 bg-transparent p-1.5">
    <p class="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white dark:bg-neutral-200 dark:text-neutral-900">
      <slot />
    </p>
  </div>
</template>

<style scoped>
.at-anchor { position-area: block-start; position-try-fallbacks: flip-block; margin: 0; }
.surface-enter-active, .surface-leave-active { transition: opacity 100ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; }
</style>
```

[`InfoTip.vue`](../playground/base/app/components/InfoTip.vue)

```vue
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
  <span class="inline-flex" @mouseenter="isOpen = true" @mouseleave="isOpen = false" @focusin="isOpen = true" @focusout="isOpen = false">
    <button
      ref="button" type="button" :aria-label="label" :aria-describedby="isOpen ? id : undefined"
      class="size-6 cursor-help border border-neutral-400 rounded-full bg-white text-sm font-semibold dark:border-neutral-600 dark:bg-neutral-800"
    >
      ?
    </button>
    <SurfaceHost v-model:open="isOpen" :surface="hint" :props="{ text }" />
  </span>
</template>
```

## None

A surface that brings its own window. With `presentation: false` nothing stands around it, also not the adaptive one:

```ts
const guide = defineSurface(SizeGuide, { presentation: false })
```

The component does all of the work itself: the element, the role, the focus and the keys. This one uses
`BaseDialog.vue` for that, so it has what the modal ones share.

[`SizeGuide.vue`](../playground/base/app/components/SizeGuide.vue)

```vue
<script setup lang="ts">
/** Brings its own window, so no presentation stands around it. */
defineEmits<{ dismiss: [] }>()
const sizes = { S: '86 to 92', M: '93 to 99', L: '100 to 106', XL: '107 to 113' }
</script>

<template>
  <BaseDialog title="Size guide" class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-lg" @dismiss="$emit('dismiss')">
    <div class="p-6">
      <h2 class="text-xl font-semibold">
        Size guide
      </h2>
      <table class="mt-4 w-full text-left">
        <thead>
          <tr>
            <th class="py-1">
              Size
            </th>
            <th class="py-1">
              Chest in cm
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(chest, size) in sizes" :key="size" class="border-t border-neutral-200 dark:border-neutral-800">
            <td class="py-1">
              {{ size }}
            </td>
            <td class="py-1">
              {{ chest }}
            </td>
          </tr>
        </tbody>
      </table>
      <button class="button mt-6" type="button" @click="$emit('dismiss')">
        Close
      </button>
    </div>
  </BaseDialog>
</template>
```

## With a library

The package needs none, and it works with the one you have. The second playground replaces two components with ones on
`reka-ui` that take the same props: [`BaseDialog.vue`](../playground/reka-ui/app/components/BaseDialog.vue) and
[`AppPopover.vue`](../playground/reka-ui/app/components/AppPopover.vue). Everything else stays as it is. Start it with
`pnpm playground:reka-ui`.

What to look at when you build one on a library of your own:

- Tell the library that the window is open only when it is in the page. While the content loads, the window is not
  there yet, and the library cannot hide the rest of the page from a screen reader.
- Give the focus back to `opener` from `useSurfaceContext()`. The library knows only the element that had the focus
  before, and that is gone when one surface has replaced another.
- Keep one root element. A `<Teleport>` as the root has no leave transition.
- Give that element the `transition-duration` of the longest transition, also when only elements inside it move, such as a
  panel over a backdrop. Vue looks at the root to know when the surface has left. Without a duration there, it goes at once.
- With `inheritAttrs: false`, put the attribute `style` on the root. The server hides a closed `keep-mounted` surface with
  it, and on another element it would stay there: the surface would never show. In development the browser warns about it.

### Widgets of somebody else

Cookie banners, chats and address suggestions put their own elements into `body`. Two things go wrong when a window is open:

- A modal of the browser makes everything outside of it inert. Nobody can click the widget or type in it, and it lies below
  the window. No `z-index` changes that, and neither does `showPopover()` on the widget.
- For a window from a library, a click in the widget is a click outside, and closes it.

[`BaseDialogWithWidgets.vue`](../playground/reka-ui/app/components/BaseDialogWithWidgets.vue) takes the props of
`BaseDialog.vue` and can replace it. It is a `<div>`, and [`focus-trap`](https://github.com/focus-trap/focus-trap) holds the
focus. The second playground has [a page with it](https://andrewbogdanovtss.github.io/vue-hoverboard/reka-ui/widgets/).

- **The list:** `WIDGETS` has the selector of each widget. What is not in it is inert, as behind any modal.
- **A click** in a widget leaves the window open. Only a click on the backdrop dismisses the surface.
- **Keys:** `Tab` goes from the last button of the window into the widget, and from there back to the first field. `Escape`
  dismisses the surface, but not from a widget.
- **A screen reader** finds the widget too. So the window has no `aria-modal`.
- **A widget that comes later** than the window counts from then on, when it is a child of `body`.
- **The `z-index`** of a widget has to be higher than the one of the window. Nothing here is in the top layer.

Two limits come from `focus-trap`. `Tab` passes by an `<iframe>`, so a widget in one is only for the mouse. And a widget
with a positive `tabindex` stops it with an error: leave such a widget out of the list.
