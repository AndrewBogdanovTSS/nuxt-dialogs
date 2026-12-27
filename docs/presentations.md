# Presentations

A presentation is the component that stands around a surface: its window, its backdrop and its place on the
screen. The package ships none, because it has no styles and renders no element of its own
([DEC-0007](decisions/0007-presentation-contract.md)). Copy the ones below and change them as you like.

Each of them has a page in the playground, where you can open it: `pnpm playground`. The classes are those of UnoCSS
with `presetWind4`, which has the names of Tailwind CSS 4.

| Type                      | For                                        | Role            |
|---------------------------|--------------------------------------------|-----------------|
| [Adaptive](#adaptive)     | Any form. The default                      | `dialog`        |
| [Modal](#modal)           | Something that has to be done first        | `dialog`        |
| [Alert](#alert)           | A question before something is gone        | `alertdialog`   |
| [Panel](#panel)           | Something long, such as filters on a phone | `dialog`        |
| [Side panel](#side-panel) | Something to read beside the page          | `dialog`        |
| [Banner](#banner)         | A message that can wait                    | `complementary` |
| [None](#none)             | A surface with a window of its own         | Yours           |

The first four are modal: the page behind waits until they close.

## Use them

Copy the types that you need, with `BaseDialog.vue` for the modal ones, and give each type a name:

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
      banner: 'AppBanner'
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
the imports that Nuxt does for you: `BaseDialog` in each modal type, `useSurfaceContext` from `vue-hoverboard`, and
`nextTick`, `useTemplateRef` and `watch` from `vue`.

## What the modal ones share

Adaptive, modal, alert and panel are made of one component, `BaseDialog.vue`.

- **Element:** `<dialog>`, opened with `showModal()`. The browser puts it above everything else.
- **Name:** the prop `title` is what a screen reader calls it. Always give one.
- **Focus:** goes to the first field, or to the element with `autofocus`. It stays inside, and returns to the element that
  had it before.
- **Keys:** `Tab` and `Shift+Tab` move inside. `Escape` dismisses the surface, and the result has the reason `user`.
- **The page behind:** nobody can click it, and it does not scroll. It does not jump when its scrollbar goes.
- **A click outside** dismisses the surface, in browsers that know the attribute `closedby`.
- **In the HTML of the server** it is visible, but not modal. It becomes modal when the page has hydrated.
- **The transition** has the classes of `<Transition name="surface">`, which the package puts on the root element. Set
  `--surface-from` to say where the window comes from.

[`BaseDialog.vue`](../playground/base/app/components/BaseDialog.vue)

```vue
<script setup lang="ts">
/** What each modal and panel here is made of: the element of the browser, which holds the focus and knows Escape. */
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { open, opener } = useSurfaceContext()
const dialog = useTemplateRef('dialog')
/** In the HTML of the server it is visible, but not modal yet. */
const openAtFirst = open.value

const show = (element: HTMLDialogElement) => {
  const { clientWidth, style } = document.documentElement
  // The scrollbar goes while a modal is open. The page keeps its place, so that nothing jumps.
  if (!document.querySelector('dialog:modal')) style.setProperty('--scrollbar', `${innerWidth - clientWidth}px`)
  element.removeAttribute('open')
  element.showModal()
}

/** Gives the page back at once, and stays visible for the leave transition. */
const leave = (element: HTMLDialogElement) => {
  const hadFocus = element.contains(document.activeElement)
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
    class="fixed z-10 overflow-y-auto bg-white text-slate-900 shadow-xl" @cancel="onCancel" @close="onClose"
  >
    <slot />
  </dialog>
</template>

<style scoped>
.surface-enter-active, .surface-leave-active { transition: opacity 200ms, translate 200ms; }
.surface-enter-from, .surface-leave-to { opacity: 0; translate: var(--surface-from, 0 1rem); }
dialog { --dim: rgb(15 23 42 / 40%); }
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

## Adaptive

What stands around every surface that names no presentation. It is one component whose CSS follows the width of the
screen, also while it is open: a sheet at the bottom of a narrow screen, and a modal in the middle of a wide one.

| Element                       | Role     | Focus                                   | Keys                         |
|-------------------------------|----------|-----------------------------------------|------------------------------|
| `<dialog>` with `showModal()` | `dialog` | Starts at the first field, stays inside | `Tab`, `Shift+Tab`, `Escape` |

[`AppAdaptive.vue`](../playground/base/app/components/AppAdaptive.vue)

```vue
<template>
  <!-- A sheet at the bottom of a narrow screen, and a modal in the middle of a wide one -->
  <BaseDialog class="inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] max-w-none w-full rounded-t-2xl [--surface-from:0_100%] lg:inset-0 lg:m-auto lg:h-fit lg:w-140 lg:rounded-2xl lg:[--surface-from:0_1rem]">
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
<template>
  <BaseDialog class="inset-0 m-auto h-fit max-h-[90dvh] w-140 max-w-[calc(100vw-2rem)] rounded-2xl">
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
  /** The id of the text in the content that says what happens. A screen reader reads it at once. */
  describedBy?: string
}>()
</script>

<template>
  <!-- A question that wants an answer: a click outside is none -->
  <BaseDialog
    role="alertdialog" closedby="closerequest" :aria-describedby="describedBy"
    class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-2xl"
  >
    <slot />
  </BaseDialog>
</template>
```

## Panel

A modal at the side of the screen, for something long.

| Element                       | Role     | Focus                                   | Keys                         |
|-------------------------------|----------|-----------------------------------------|------------------------------|
| `<dialog>` with `showModal()` | `dialog` | Starts at the first field, stays inside | `Tab`, `Shift+Tab`, `Escape` |

[`AppPanel.vue`](../playground/base/app/components/AppPanel.vue)

```vue
<template>
  <BaseDialog class="inset-y-0 left-auto right-0 m-0 h-dvh max-h-none max-w-90 w-full [--surface-from:100%_0]">
    <slot />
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
const { open, opener, level } = useSurfaceContext()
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
    class="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none max-w-80 w-full overflow-y-auto border-l border-slate-200 bg-white text-slate-900 shadow-xl"
    @keydown.esc="$emit('dismiss')"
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
  <aside :aria-label="title" :style="{ zIndex: 10 + level }" class="fixed inset-x-0 bottom-0 bg-teal-900 text-white shadow-xl">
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
  <BaseDialog title="Size guide" class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-2xl" @dismiss="$emit('dismiss')">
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
          <tr v-for="(chest, size) in sizes" :key="size" class="border-t border-slate-200">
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

The package needs none, and it works with the one you have. The second playground replaces `BaseDialog.vue` with
[one on `reka-ui`](../playground/reka-ui/app/components/BaseDialog.vue) that takes the same props. All types stay as they
are. Start it with `pnpm playground:reka-ui`.

What to look at when you build one on a library of your own:

- Tell the library that the window is open only when it is in the page. While the content loads, the window is not
  there yet, and the library cannot hide the rest of the page from a screen reader.
- Give the focus back to `opener` from `useSurfaceContext()`. The library knows only the element that had the focus
  before, and that is gone when one surface has replaced another.
- Keep one root element. A `<Teleport>` as the root has no leave transition.
