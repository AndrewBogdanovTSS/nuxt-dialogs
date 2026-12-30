# From `createTemplatePromise` to surfaces

Many apps have built their dialogs on [`createTemplatePromise`](https://vueuse.org/createTemplatePromise) of VueUse. They can move
file by file. First the old function runs on this package, with the same calls. Then one dialog after the other becomes a surface.
In between, both ways live side by side and share one order: what is on top, and what closes what.

## First: the old calls on this package

[Install the package](../README.md#begin), and copy this file into the app:

[`createTemplatePromise.ts`](../test/examples/around/createTemplatePromise.ts)

```ts
import { defineComponent, h, ref } from 'vue'
import type { SlotsType } from 'vue'
import { defineSurface, SurfaceHost } from 'vue-hoverboard'

interface SlotProps<Return, Args> {
  args: Args
  resolve: (answer: Return | Promise<Return>) => void
  reject: (reason: unknown) => void
  isResolving: boolean
}

/** The function of VueUse with the same calls, on surfaces. `start()` gives `undefined` when nobody has answered. */
export const createTemplatePromise = <Return, Args extends unknown[] = []>({ singleton = false } = {}) => {
  type Slots = SlotsType<{ default: SlotProps<Return, Args> }>

  const Content = defineComponent({
    props: { args: { type: Array, required: true } },
    // A promise, because an answer can be one, and because it can carry the reason of `reject()`
    emits: { resolve: (_answer: Promise<Return>) => true },
    slots: Object as Slots,
    setup(props, { emit, slots }) {
      const isResolving = ref(false)
      const settle = (answer: Promise<Return>) => {
        isResolving.value = true
        const end = () => emit('resolve', answer)
        answer.then(end, end)
      }
      // One element around the slot, which does not change its layout
      return () => h('div', { style: { display: 'contents' } }, slots.default?.({
        args: props.args as Args,
        resolve: (answer) => settle(Promise.resolve(answer)),
        reject: (reason) => settle(Promise.reject(reason)),
        isResolving: isResolving.value
      }))
    }
  })

  // The slot brings its own window, and it closes with its page and not with each new path
  const surface = defineSurface(Content, { presentation: false, closeOnNavigation: false, once: singleton })

  const start = async (...args: Args) => {
    const result = await surface.open({ args })
    return result.status === 'resolved' ? result.value : undefined
  }

  const component = defineComponent({
    slots: Object as Slots,
    setup: (_, { slots }) => () => h(SurfaceHost, { surface }, slots)
  })
  return Object.assign(component, { start })
}
```

After that, only the import of a dialog changes:

```vue
<!-- DeleteButton.vue -->
<script setup lang="ts">
import { createTemplatePromise } from './createTemplatePromise' // before: '@vueuse/core'

const DeleteDialog = createTemplatePromise<boolean, [name: string]>()
const ask = async (name: string) => {
  if (await DeleteDialog.start(name)) remove(name)
}
</script>

<template>
  <button @click="ask('Home')">Delete</button>
  <DeleteDialog v-slot="{ args, resolve }">
    <dialog open>
      Delete {{ args[0] }}?
      <button @click="resolve(true)">Delete</button>
      <button @click="resolve(false)">Cancel</button>
    </dialog>
  </DeleteDialog>
</template>
```

- `start()`, `args`, `resolve()`, `reject()`, `isResolving` and `singleton` work as before. The answer is the bare value, so
  `if (await DeleteDialog.start())` is still right here.
- The slot keeps its own window. Its look, its focus and its keys stay as they are.
- The option `transition` and the slot props `promise`, `options` and `key` are not there. The transition comes back with
  [a presentation](presentations.md).

### What changes at once

- **A dialog ends when its page goes.** With VueUse the promise of such a dialog did not end, and the code after `await` did not
  run. Now `start()` gives `undefined`, and that code runs. Look at each place where no answer leads to an action, such as
  `if (!(await DeleteDialog.start(name))) goBack()`.
- **Others can close it,** with `useSurfaces().closeAll()` or with the mode `replace`. That gives `undefined` too.
- **On the server** `start()` gives `undefined` at once.

So the type of the answer is `boolean | undefined` in this example, and TypeScript shows the places that expect only a `boolean`.

## Then: one dialog after the other

What stood in the slot becomes a component, without the window around it:

```vue
<!-- ConfirmDelete.vue -->
<script setup lang="ts">
defineProps<{ name: string }>()
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <div>
    Delete {{ name }}?
    <button @click="$emit('resolve')">Delete</button>
    <button @click="$emit('dismiss')">Cancel</button>
  </div>
</template>
```

```ts
const confirmDelete = defineSurface(ConfirmDelete, { presentation: 'modal', presentationProps: { title: 'Delete' } })

const ask = async (name: string) => {
  const answer = await confirmDelete.open({ name })
  if (answer.status === 'resolved') remove(name)
}
```

> [!WARNING]
> **The result is an object now.** `if (await DeleteDialog.start(name))` was right, and `if (await confirmDelete.open({ name }))` is
> always true. TypeScript does not object, and a refusal then counts as a consent. Check `status` in every place that you move.
> [The rule for ESLint](../README.md#a-rule-for-eslint) finds these conditions
> ([issue 49](https://github.com/AndrewBogdanovTSS/vue-hoverboard/issues/49)). Turn it on before you move the first dialog.

### What it was, and what it is now

| With `createTemplatePromise` | With a surface |
|---|---|
| `createTemplatePromise<Answer, Args>()` | `defineSurface(Component)`. The types come from the props and the events of the component |
| `<DeleteDialog v-slot="{ args, resolve }">` in the template | Nothing. The surface needs no place in a template |
| A slot that uses the state of the page, or what the page provides | [`<SurfaceHost>`](../README.md#in-the-page), which has a slot too |
| `start(name)` | `open({ name })` |
| `resolve(value)` | `$emit('resolve', value)` |
| `resolve(false)` or `resolve()` for "Cancel" and for the cross | `$emit('dismiss')` |
| `if (await start(name))` | `const answer = await open({ name })`, and then `if (answer.status === 'resolved')` |
| `reject(reason)` | Nothing. `open()` never throws because of the user. An error that the page has to know is a value of `resolve` |
| `resolve(promise)` with `isResolving` | The component waits for the promise, and then emits `resolve` |
| `singleton: true` | [`once: true`](../README.md#a-second-click) |
| `transition` | The presentation has it, with [the classes `surface-*`](presentations.md#what-the-modal-ones-share) |
| `<component :is="isWide ? AppModal : AppPanel">` in the slot | [`presentation: { base: 'panel', lg: 'modal' }`](../README.md#presentations) |
| A dialog in the layout, and a store that opens it from anywhere | `confirmDelete.open()` from anywhere |

### What changes with a surface

- **Names by breakpoint do not follow a resize.** The width chooses when the surface opens, and the choice stays until it closes. A
  slot with `isWide` changed its window at once. When only the look depends on the width, one presentation with CSS does that.
- **A new path closes it,** with the reason `navigation`. `closeOnNavigation: false` keeps it open.
- **It renders in `body`,** and sees what the app provides, but nothing from the page. With a `<SurfaceHost>` in the page it does.

## The order

1. Dialogs without an answer. Nothing can go wrong with `status` there.
2. Dialogs with an answer, each with all the places that open it.
3. Dialogs whose slot uses the state of the page. They get a `<SurfaceHost>`.
4. When nothing imports `createTemplatePromise.ts` any more, delete it.
