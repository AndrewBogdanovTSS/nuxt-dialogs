<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/logo/logo-dark-still.svg">
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/logo/logo-light-still.svg">
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo/logo-dark.svg">
    <img src="docs/logo/logo-light.svg" alt="A hoverboard, drawn with neon lines" width="260">
  </picture>
</p>

<h1 align="center">vue-hoverboard</h1>

Every surface above your page, for Vue and Nuxt: modals, panels, banners, toasts, popovers, menus and tooltips. Headless and typed.
You open one from anywhere, and `open()` returns a promise with the answer.

```ts
const filtersPanel = defineSurface(Filters)

const selection = await filtersPanel.open()
if (selection.status === 'resolved') save(selection.value) // an array of strings, as `Filters` says
```

- **The package keeps the order.** What is on top, what closes on a new page, what replaces what, and what loads when.
- **The look is yours.** A presentation is a component of your app: the window around the content, with its element, its
  focus and its CSS. [Nine of them](docs/presentations.md) are there to copy.
- **It needs only Vue,** and adds about 6 kB to an app, with gzip. The Nuxt module is an entry of its own.

**[Try it in the playground](https://andrewbogdanovtss.github.io/vue-hoverboard/)**. It has a page for each presentation and each feature, with its code.

## Begin

```bash
npm install vue-hoverboard
```

Every app needs one component for the window around its surfaces. This is a small one. The
[documentation](docs/presentations.md) has better ones, with a backdrop, transitions and the focus for every case.

```vue
<!-- AppDialog.vue -->
<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { useSurfaceContext } from 'vue-hoverboard'

// The name of the window for a screen reader
defineProps<{ title: string }>()
defineEmits<{ dismiss: [] }>()
const { open } = useSurfaceContext()
const dialog = useTemplateRef('dialog')
watch([dialog, open], ([element, isOpen]) => {
  if (isOpen) element?.showModal()
  else element?.close()
}, { flush: 'post' })
</script>

<template>
  <!-- The browser asks to close it, for example with Escape. The surface decides. -->
  <dialog ref="dialog" :aria-label="title" @cancel.prevent="$emit('dismiss')">
    <slot />
  </dialog>
</template>
```

### In a Vue app

```ts
// main.ts
import { createApp } from 'vue'
import { createHoverboard } from 'vue-hoverboard'
import App from './App.vue'
import AppDialog from './AppDialog.vue'

createApp(App)
  .use(createHoverboard({ presentations: { adaptive: AppDialog } }))
  .mount('#app')
```

- `adaptive` is the presentation of every surface that names no other.
- With Vue Router, use `createHoverboard({ router, presentations })`. Then a surface closes when the path changes.
- Use it before `mount()`. After that, nothing would show the surfaces, and it warns in development.

### In a Nuxt app

Put `AppDialog.vue` in `app/components`, and name it in the configuration:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt'],
  hoverboard: { presentations: { adaptive: 'AppDialog' } }
})
```

Nuxt then imports `defineSurface`, `useSurfaces`, `useSurfaceContext` and `<SurfaceHost>` by itself, and the names from the
configuration have types. The router is connected.

### The first surface

It is a component like any other. It emits `resolve` with the answer, or `dismiss`.

```vue
<!-- Filters.vue -->
<script setup lang="ts">
import { ref } from 'vue'

const { sizes = [] } = defineProps<{ sizes?: string[] }>()
defineEmits<{ resolve: [sizes: string[]], dismiss: [] }>()
const chosen = ref([...sizes])
</script>

<template>
  <form @submit.prevent="$emit('resolve', chosen)">
    <label v-for="size in ['S', 'M', 'L']" :key="size">
      <input v-model="chosen" type="checkbox" :value="size"> {{ size }}
    </label>
    <button>Apply</button>
    <button type="button" @click="$emit('dismiss')">Cancel</button>
  </form>
</template>
```

`defineSurface()` makes something of it that any component can open:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { defineSurface } from 'vue-hoverboard'
import Filters from './Filters.vue'

const sizes = ref<string[]>([])
const filtersPanel = defineSurface(Filters, { presentationProps: { title: 'Filters' } })

const choose = async () => {
  const selection = await filtersPanel.open({ sizes: sizes.value })
  if (selection.status === 'resolved') sizes.value = selection.value
}
</script>

<template>
  <button @click="choose">Filters ({{ sizes.length }})</button>
</template>
```

The props of `open()` and the type of the answer come from the component. `presentationProps` go to the window. Its `title` is the
name for a screen reader, and every dialog needs one, also when nobody sees it.

## The answer

`open()` never throws because of the user. It gives one of two:

- `{ status: 'resolved', value }`: the component emitted `resolve`.
- `{ status: 'dismissed', reason }`: it closed without an answer.

| Reason | When |
|---|---|
| `user` | The surface or its presentation emitted `dismiss`, for example after Escape. Or the user went [back](#the-back-button) |
| `close` | The app closed it |
| `replaced` | Another surface took its place |
| `navigation` | The path changed |
| `unmounted` | The page with its host or its anchor went away |
| `ssr` | `open()` was called on the server, where nothing opens |
| `error` | The component failed before anybody saw it, or can no longer render. `error` has what it threw |

**The answer is always an object, so `if (await filtersPanel.open())` is always true.** Check `status`.
[A rule for ESLint](#a-rule-for-eslint) finds this mistake.

## Options

They go to `defineSurface()`, and `open()` takes them too. There they win.

| Option | Values | Without it |
|---|---|---|
| `presentation` | A name, `false` for no window, or [names by width](#presentations) | `'adaptive'` |
| `presentationProps` | Props for the presentation, such as a title. Here those of both places [merge](#in-the-page) | None |
| `mode` | `'stack'`: on top. `'replace'`: in place of the top one. `'detached'`: outside of the order, for a banner or a tooltip | `'stack'` |
| `anchor` | [The element that it stands at](#at-an-element): an element, a ref or a function | Over the page |
| `closeOnNavigation` | `false` keeps it open on a new path | `true` |
| `closeOnBack` | `true` lets [the Back button](#the-back-button) close it | `false` |
| `once` | `true`: an `open()` while it is open [opens no second one](#a-second-click) | `false` |
| `whileLoading` | [What shows while the content loads](#slow-content) | `'hide'` |

An option can be a getter, which is read each time the surface opens. So it can come from a configuration that is not there yet
when the file with your surfaces loads:

```ts
const address = defineSurface(AddressForm, {
  get presentation() {
    return config.isCompact ? 'panel' : 'modal'
  }
})
```

A surface also has `close()`, and `isOpen` and `isLoading`, which are reactive. `useSurfaces()` is for all of them: `open()` for
[a name](#by-name) or for a component without `defineSurface()`, `closeTop()`, `closeAll()`, and `stack` with everything that is open.

### Presentations

One component can look different by its CSS alone, for example a sheet on a phone and a modal on a wide screen. That is what
`adaptive` is for. When two looks behave differently too, register both, and the width decides at the moment of opening:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt'],
  hoverboard: {
    presentations: { modal: 'AppModal', panel: 'AppPanel' },
    breakpoints: { lg: 1024 }
  }
})
```

```ts
const address = defineSurface(AddressForm, { presentation: { base: 'panel', lg: 'modal' } })
```

Without Nuxt, the same names go to `createHoverboard()`, with the components themselves. Their types come from you:

```ts
// hoverboard.d.ts
import type AppModal from './AppModal.vue'
import type AppPanel from './AppPanel.vue'

declare module 'vue-hoverboard' {
  interface SurfacePresentations { modal: typeof AppModal, panel: typeof AppPanel }
  interface SurfaceBreakpoints { lg: true }
}
```

A prop in `presentationProps` that no presentation has is then a type error, and so is a wrong value. The name that a surface
chooses does not count: a prop of the panel passes for a modal too. With `modal: true` instead of a type, any prop passes. In
Nuxt the module writes these types.

[docs/presentations.md](docs/presentations.md) has the element, the role, the focus, the keys and the code of each type:
adaptive, modal, alert, panel, side panel, banner, toast, popover dialog, mega menu and tooltip.

### At an element

With an `anchor`, a surface stands at an element, such as a cart below its button. It closes when that element goes, and one
whose anchor is inside a modal renders in that modal.

```vue
<script setup lang="ts">
const button = useTemplateRef('button')
const cart = defineSurface(MiniCart, { presentation: 'popover', presentationProps: { title: 'Cart' }, anchor: button })
</script>

<template>
  <button ref="button" @click="cart.open({ items: [] })">Cart</button>
</template>
```

The package finds the element, and the presentation finds the place, with CSS or with a library.

### Slow content

`defineAsyncComponent()`, the `Lazy` components of Nuxt and an `async setup` all work. By default the window waits for its
content and comes in at its full size. Until then `isLoading` is true, so that the button can say it.

```ts
defineSurface(AddressForm, { whileLoading: 'show' }) // the window at once, and it draws a skeleton itself
defineSurface(AddressForm, { whileLoading: { minHeight: 300 } }) // the window at once, with room for the content
```

Sizes can have names, and each presentation has its own. With these, `whileLoading: 'md'` means the size of the window that
the surface opens in:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['vue-hoverboard/nuxt'],
  hoverboard: {
    presentations: { modal: 'AppModal', panel: 'AppPanel' },
    sizes: {
      modal: { md: { minWidth: 480, minHeight: 300 } },
      panel: { md: { minWidth: 320, minHeight: '100vh' } }
    }
  }
})
```

The page stays usable while a surface loads, so somebody can click its button again.

### A second click

Each `open()` opens a surface, one above the other. With `once`, a second one opens nothing while the first is open or loading:

```ts
const signIn = defineSurface(SignIn, { once: true })

void signIn.open()
const answer = await signIn.open() // the answer of the first one
```

- The props and the other options of the second call do not count.
- When the first one has closed, `open()` opens the surface again.
- It wins over a `<SurfaceHost>` with [one instance](#in-the-page), where a second `open()` takes the place of the first otherwise.

### By name

A surface can have a name. Any part of the app can then open it without its component: a message of a server, a plugin or a
layer. The names are the exports of one file:

```ts
// surfaces.ts
import { defineAsyncComponent } from 'vue'
import { defineSurface } from 'vue-hoverboard'

// Lazy, because every page loads this file
export const filtersPanel = defineSurface(defineAsyncComponent(() => import('./Filters.vue')), { presentationProps: { title: 'Filters' } })
```

```ts
import { useSurfaces } from 'vue-hoverboard'

const { open } = useSurfaces()
const selection = await open('filtersPanel', { sizes: ['M'] }) // the types are those of `filtersPanel`
```

- **In a Nuxt app** the file is `app/surfaces.ts`, and the module finds it. The lazy components come from `#components`. A layer
  can have such a file too, and the app overrides its names. [Each name is an auto-import](#names-in-a-nuxt-app) as well.
- **In a Vue app** `createHoverboard()` gets the file, and the types come from you:

```ts
// main.ts
import * as surfaces from './surfaces'

type Named = typeof surfaces
declare module 'vue-hoverboard' {
  interface NamedSurfaces extends Named {}
}

createHoverboard({ surfaces })
```

#### Names in a Nuxt app

`filtersPanel.open()`, `filtersPanel.close()` and `filtersPanel.isOpen` work in every component without an import. When several
layers have the name, it is the surface of the highest one, in the components of the layers below too.

- **An import from the file of a layer**, such as `import { filtersPanel } from '../surfaces'`, skips the surface with which the
  app overrides that name, and the hooks hear no name. Take `import { filtersPanel } from '#imports'` where an import has to be.
- **A name that the browser has**, such as `confirm`, `alert` or `menubar`, is no auto-import, and the module warns.
  `confirm('Sure?')` stays the function of the browser. Give such a surface another name, for example `confirmDelete`. By its
  name it opens all the same.
- **A composable with the same name** stays the auto-import, and Nuxt warns. The surface opens by its name all the same.

### By a link

A link such as `/shop#modal=sizeGuide` can open a surface on any page, and the page has nothing for it. That is a recipe to copy:
[`useSurfaceInUrl.ts`](playground/base/app/composables/useSurfaceInUrl.ts). An app calls it once.

```ts
// In the `setup` of app.vue
useSurfaceInUrl({
  sizeGuide: () => sizeGuide,
  voucher: () => isGuest.value ? voucher : undefined
})
```

- **Anybody can write a link,** so only the names in this list open. Each one can still say no, as `voucher` does here. Then
  nothing opens, the user stays on the page, and the name goes out of the address. It can also give another surface, which opens
  in its place.
- **Closing the surface takes the name out of the address** and keeps the query. The Back button closes it too, so it needs no
  `closeOnBack`.
- **A link has no props.** TypeScript refuses a surface that needs some. For that one, take the query and a
  [`<SurfaceHost>`](#in-the-page).
- **For a router a hash is a place in the page.** Nuxt goes to the top when it is gone, and the recipe prevents that. In development
  the router still warns when such a link loads the page, because no element has that place.
- **Without Nuxt** the file needs its imports from `vue` and `vue-router`.

## In the page

A surface needs no place in a template. A `<SurfaceHost>` gives it one, for three things: slots, content in the HTML of the
server, and a state of the page that opens it.

```vue
<!-- ProductPage.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { defineSurface, SurfaceHost } from 'vue-hoverboard'
import { useRoute, useRouter } from 'vue-router'
import QuickShop from './QuickShop.vue'
import ShopLinks from './ShopLinks.vue'

const menu = defineSurface(ShopLinks, { presentationProps: { title: 'Shop' } })
const shop = defineSurface(QuickShop, { presentationProps: { title: 'Quick shop' } })

// Opens at `?product=1`, and closing it cleans the address
const route = useRoute()
const router = useRouter()
const isOpen = computed({
  get: () => Boolean(route.query.product),
  set: () => void router.replace({ query: { ...route.query, product: undefined } })
})
</script>

<template>
  <!-- Closed, but its links are in the HTML that a search engine reads -->
  <SurfaceHost :surface="menu" keep-mounted />
  <SurfaceHost v-model:open="isOpen" :surface="shop" :props="{ id: String(route.query.product) }" />
</template>
```

When more than one surface follows the query, or the page has a hash, copy the recipe
[`useSurfaceInQuery.ts`](playground/base/app/composables/useSurfaceInQuery.ts) in place of the `computed`:

```vue
<script setup lang="ts">
const shop = defineSurface(QuickShop, { presentationProps: { title: 'Quick shop' } })

// The value of `?product=1` becomes the props. Without props, as for an unknown product, nothing opens
const { isOpen, props } = useSurfaceInQuery('product', (id) => {
  const product = products.find((one) => one.id === id)
  return product && { product: product.name }
})
</script>

<template>
  <SurfaceHost v-model:open="isOpen" :surface="shop" :props="props" />
</template>
```

- **Closing the surface takes only its own name out of the address.** The rest of the query and the hash stay. When `closeAll()`
  closes several, they clean the address one after the other. By hand, the second would bring back the name of the first.
- **Together with [a link that names a surface](#by-a-link)** `closeAll()` can leave that name in the address.
- **Without Nuxt** the file needs its imports from `vue` and `vue-router`.

The event `@result` has the answer of each surface that the host has shown, also when the model has opened it.

`:props` are for the content, and `:presentation-props` for the window around it, such as its size. When they change, an open
surface changes too:

```vue
<SurfaceHost :surface="cart" :presentation-props="{ size: isWide ? 'lg' : 'md' }" />
```

The events of the content are props too, as everywhere in Vue: `flagged` is `onFlagged`, and `v-model` is a value and a listener.
An `@flagged` on the `<SurfaceHost>` itself does not reach the content.

```vue
<script setup lang="ts">
const review = defineSurface(ReviewForm, { presentationProps: { title: 'Your review' } })
const text = ref('')
const onFlagged = (reason: string) => track('flagged', reason)
</script>

<template>
  <SurfaceHost
    :surface="review"
    :props="{ onFlagged, 'modelValue': text, 'onUpdate:modelValue': (value) => { text = value } }"
  />
</template>
```

The props of the window come from three places: `defineSurface()`, the host and `open()`. They merge, and for each prop the last
of the three that has it wins. `undefined` in `open()` takes one away.

Inside a surface, `useSurfaceContext()` gives any component, however deep, `resolve()`, `dismiss()` and
[what a presentation needs to know](docs/presentations.md#what-a-presentation-gets). Outside of one it throws, so a component in
the wrong place shows at once. One that belongs in both places, such as a form with a button that closes its window, asks with
`optional`:

```ts
import { useSurfaceContext } from 'vue-hoverboard'

const surface = useSurfaceContext({ optional: true }) // `undefined` in a page
const close = () => surface?.dismiss()
```

## Hear of every surface

For analytics, for example. In Nuxt these are the hooks `surface:open` and `surface:close`. Without it, they are options:

```ts
createHoverboard({
  onOpen: ({ content }) => track('open', content.name),
  onClose: ({ content }, result) => track('close', content.name, result.status)
})
```

`content.name` is [the name](#by-name) of the surface, if it has one. It is there however the surface was opened.

In development, Nuxt DevTools have the tab "Surfaces". It shows what is open now, with its props, and how the last surfaces ended.

## Stories and tests

Neither needs a mock. [docs/testing.md](docs/testing.md) shows how a story gives a component its real surface, and how a test
answers for the user.

## A rule for ESLint

TypeScript does not object to `if (await signIn.open())`, and a refusal then counts as a consent. This rule does:

```ts
// eslint.config.ts
import hoverboard from 'vue-hoverboard/eslint'

export default [{
  plugins: { hoverboard },
  rules: { 'hoverboard/no-result-as-condition': 'error' }
}]
```

It reports the result of `open()` in an `if`, a loop, `!`, `&&`, `||` and `? :`, also from a variable and in `.then((ok) => ...)`.

- **It knows a surface** from `defineSurface()` in the same file, from a file `surfaces.ts`, and from `useSurfaces()`. A name that
  nobody has declared counts too, because Nuxt imports the names of `app/surfaces.ts` by itself.
- **It does not see** a surface that comes from any other file, and no condition in a `<template>`.
- **In a `.vue` file** ESLint needs `vue-eslint-parser`. `eslint-plugin-vue` and `@nuxt/eslint` bring it.

## For agents

The package brings [a skill](skills/vue-hoverboard/SKILL.md) for an agent that writes the code of your app: what is different from
other dialog libraries, which window to copy, and what to check at the end. The three guides of `docs/` are in the package too, so
all of it belongs to the version that you have. An agent may not look into `node_modules` by itself, so show it the way. One of
these is enough.

**A line in the `AGENTS.md` or `CLAUDE.md` of your app.** It is for every agent that reads such a file:

```md
Before you add or change a modal, panel, popover, menu, tooltip, banner or toast,
read `node_modules/vue-hoverboard/skills/vue-hoverboard/SKILL.md`.
```

**A link in `.claude/skills`,** for Claude Code. The skill is then one of the project, and Claude takes it when a task needs it:

```bash
mkdir -p .claude/skills
ln -s ../../node_modules/vue-hoverboard/skills/vue-hoverboard .claude/skills/vue-hoverboard
```

On Windows, with the developer mode on:

```powershell
cmd /c "mkdir .claude\skills & mklink /D .claude\skills\vue-hoverboard ..\..\node_modules\vue-hoverboard\skills\vue-hoverboard"
```

**[TanStack Intent](https://tanstack.com/intent/latest/docs/overview),** for an app with skills from more than one package:

```bash
npm install -D @tanstack/intent
npx intent install
```

It asks which packages an agent may use, and writes into `AGENTS.md` how to find their skills. The agent has to be allowed to run
`intent`.

## From `createTemplatePromise`

An app whose dialogs stand on that function of VueUse can move file by file. [docs/migration.md](docs/migration.md) has an adapter
that keeps the old calls, and a table of what becomes what.

## The router

A surface closes with the reason `navigation` when the path changes, but not for a new query or hash. The Nuxt module connects
the router itself. A Vue app gives it to `createHoverboard({ router })`. Three functions are for an app that does more:

- `beginNavigation(to, from)`, in a guard that comes before `createHoverboard()` and opens a surface. Otherwise the navigation
  closes that surface too.
- `setLeaving(true)` while `<Suspense>` keeps the old page and the address is new already, and `setLeaving(false)` after
  that. In between, a `<SurfaceHost>` on the old page does not write to its model.
- `dismissAll('unmounted')`, when an error page takes the place of the app.

### The Back button

```ts
const filtersPanel = defineSurface(Filters, { presentation: 'panel', closeOnBack: true })
```

The Back button of the browser, or its gesture on a phone, now closes the surface, and the address stays the same. For that the
surface has an entry in the history while it is open. However it closes, the entry goes with it, and the router hears nothing of
that. When the address should say what is open, use [a query](#in-the-page) instead.

## Limits

- **On the server** only a `<SurfaceHost>` renders, with `keep-mounted` or `v-model:open`. The presentation has to be one name
  there, because the server does not know the width of the screen.
- **A prerendered page** was made without the query and the cookies of this visitor. A surface that follows the query opens
  after the page has mounted. One that follows a cookie needs a state that the app sets after mounting.
- **`keep-mounted`** adds its content to the HTML of every page that it stands on, and keeps what the user typed.
- **The focus, the keys and the place** belong to the presentation. The ones to copy have tests in Chromium, and the main ones
  in the engines of Firefox and Safari too. Nobody has tried them on a real iPhone or Mac.
- **A modal `<dialog>`** makes the rest of the page inert, a cookie banner or a chat of somebody else too. For a page with such
  widgets there is [another window to copy](docs/presentations.md#widgets-of-somebody-else).
- **Vue 3.5 or newer**, and Nuxt 4 for the module.
- **A build tool** that knows `process.env.NODE_ENV`, such as Vite, webpack or Nuxt. The warnings of the package are only in
  development.

## Development

```bash
pnpm install
```

[The playground](https://andrewbogdanovtss.github.io/vue-hoverboard/) is a Nuxt app with UnoCSS. Each commit of `main` publishes it:

```bash
pnpm playground
```

The package needs no library for its dialogs, and it works with the one you have. The second playground shows that with
[`reka-ui`](https://reka-ui.com). It is a Nuxt app over the first one as a layer, and replaces two components. One page is only
there: a modal that leaves the widgets of somebody else usable.
[It has a site too](https://andrewbogdanovtss.github.io/vue-hoverboard/reka-ui/):

```bash
pnpm playground:reka-ui
```

The rules for changes are in [`AGENTS.md`](AGENTS.md), and the reasons behind the API in [`docs/decisions`](docs/decisions).
