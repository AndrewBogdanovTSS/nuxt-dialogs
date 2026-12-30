---
name: vue-hoverboard
description: Opens modals, dialogs, confirmations, panels, sheets, popovers, menus, tooltips, banners and toasts in a Vue or Nuxt app with the package vue-hoverboard (defineSurface, useSurfaces, useSurfaceContext, SurfaceHost). Use it when the app has vue-hoverboard among its dependencies and a task adds, changes, tests or debugs anything that opens above the page, or moves other dialogs to this package.
license: MIT
---

# vue-hoverboard

A surface is anything above the page. `open()` shows it and returns a promise with the answer. The package keeps the order of
the surfaces and has no styles: the window around a surface is a component of the app, a **presentation**.

These files are in the package and belong to the installed version. Read the one that the task needs:

- `node_modules/vue-hoverboard/README.md`: every option, reason and function.
- `node_modules/vue-hoverboard/docs/presentations.md`: the complete code of each type of window, to copy.
- `node_modules/vue-hoverboard/docs/testing.md`: stories and tests, without mocks.
- `node_modules/vue-hoverboard/docs/migration.md`: from `createTemplatePromise` of VueUse.

Their links to `playground/` and `decisions/` lead into the repository of the package, and those files are not here.

## First look at the app

1. **Is it installed?** Nuxt has `vue-hoverboard/nuxt` in `modules`. A Vue app has `app.use(createHoverboard(...))` before `mount()`.
2. **Which presentations are there?** Their names stand under `presentations` in one of these two places. Use them. When none
   fits, copy one from `presentations.md` and register it. Do not write a window from nothing: the ones there have the element,
   the role, the focus and the keys. Their classes are those of UnoCSS and Tailwind CSS 4. An app with neither needs the same in
   its own CSS.
3. **Is there a `surfaces.ts`?** Its exports are surfaces with a name. In Nuxt they are auto-imports: `filtersPanel.open()`.

## Open one and use its answer

The content is a component that emits `resolve` with the answer, or `dismiss`. It has no window and does not know what it opens in.

```vue
<!-- DeleteQuestion.vue -->
<script setup lang="ts">
defineProps<{ name: string }>()
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <p>Delete {{ name }}?</p>
  <button type="button" autofocus @click="$emit('dismiss')">Keep it</button>
  <button type="button" @click="$emit('resolve')">Delete</button>
</template>
```

```vue
<!-- FileRow.vue -->
<script setup lang="ts">
import { defineSurface } from 'vue-hoverboard'
import DeleteQuestion from './DeleteQuestion.vue'

const { name } = defineProps<{ name: string }>()
const emit = defineEmits<{ remove: [] }>()
const question = defineSurface(DeleteQuestion, { presentationProps: { title: 'Delete the file' } })

const ask = async () => {
  const answer = await question.open({ name })
  if (answer.status === 'resolved') emit('remove')
}
</script>

<template>
  <button type="button" @click="ask">Delete {{ name }}</button>
</template>
```

The props of `open()` and the type of `answer.value` come from the component. Write no types for them. `title` is the name of the
dialog for a screen reader. Every dialog needs one, also when the design shows none, and TypeScript does not report a missing one.

## What is different from other dialog libraries

- **The answer is always an object.** `if (await question.open())` is always true, so a refusal counts as a consent, and TypeScript
  does not object. Check `answer.status === 'resolved'`. It never throws because of the user: a surface that somebody closes has
  the status `dismissed` and a `reason`.
- **No tag in the template and no `isOpen` of your own.** `defineSurface()` and `open()` are all. `question.isOpen` and
  `question.close()` are there when you need them.
- **`<SurfaceHost>` is only for four things:** a slot, what a component above provides, content in the HTML of the server
  (`keep-mounted`), and a state of the page that opens the surface (`v-model:open`).
- **There is no option for a position, a size, a title or a backdrop.** They belong to the presentation. Choose one by its name with
  `presentation`, and give it props with `presentationProps: { title: 'Delete' }`.
- **At an element,** such as a cart below its button, give the option `anchor` and a presentation for it, such as `popover`.
- **`mode` says how it joins the others.** `stack` is on top and the default. `replace` takes the place of the top one, for the next step or
  another form. `detached` is outside of the order, for a banner, a toast or a tooltip.
- **A new path closes a surface, and a new query or hash does not.** What has to stay on a new page, such as a banner, takes
  `closeOnNavigation: false`.
- **On the server `open()` opens nothing** and answers with the reason `ssr`. Call it in a handler or in `onMounted()`.
- **Each `open()` opens another one.** `once: true` lets a second click give the answer of the first.

## Install it

In a Nuxt app, with the presentations in `app/components`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt'],
  hoverboard: { presentations: { adaptive: 'AppAdaptive', modal: 'AppModal' } }
})
```

`defineSurface`, `useSurfaces`, `useSurfaceContext` and `<SurfaceHost>` are auto-imports then, and the router is connected.

In a Vue app, import them from `vue-hoverboard`, and give the plugin the components themselves. Without `router`, no surface closes on a new
page:

```ts
import { createApp } from 'vue'
import { createHoverboard } from 'vue-hoverboard'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import AppModal from './AppModal.vue'

const router = createRouter({ history: createWebHistory(), routes: [] })
createApp(App)
  .use(router)
  .use(createHoverboard({ router, presentations: { adaptive: AppModal } }))
  .mount('#app')
```

`adaptive` is the presentation of every surface that names none. In a Vue app with TypeScript, any other name needs the interface
`SurfacePresentations`, and the README has it under "Presentations".

## A state of the page opens it

When the address has to say what is open, the query is the state, and closing the surface cleans it:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { defineSurface, SurfaceHost } from 'vue-hoverboard'
import { useRoute, useRouter } from 'vue-router'
import QuickShop from './QuickShop.vue'

const shop = defineSurface(QuickShop, { presentationProps: { title: 'Quick shop' } })
const route = useRoute()
const router = useRouter()
const isOpen = computed({
  get: () => Boolean(route.query.product),
  set: () => void router.replace({ query: { ...route.query, product: undefined } })
})
</script>

<template>
  <SurfaceHost v-model:open="isOpen" :surface="shop" :props="{ id: String(route.query.product) }" />
</template>
```

## Before you finish

- Every `await` of an `open()` checks `status`.
- Every presentation name that you use is registered.
- Each dialog has a `title` in its `presentationProps`.
- In a question, the focus starts on the button that changes nothing.
- The content has no `<dialog>`, no backdrop and no `position: fixed`.
