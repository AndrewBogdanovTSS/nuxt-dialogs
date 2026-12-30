# Stories and tests

A component in a surface gets its context from the package, and a page waits for the answer of `open()`. A story and a test can
have both for real, without a mock. They need the plugin and a page: a browser, or an environment such as `happy-dom` or `jsdom`.
Without a `window` the package takes the place for a server, and nothing opens there.

## A component inside a surface

`useSurfaceContext()` throws outside of a surface. A `<SurfaceHost>` whose `open` is true gives the component a real one. What
stands in its slot goes to the component of the surface, so a small frame is enough for all stories and tests:

```vue
<!-- SurfaceFrame.vue -->
<template>
  <div>
    <slot />
  </div>
</template>
```

In Storybook, the preview installs the plugin:

```ts
// preview.ts
import { setup } from '@storybook/vue3-vite'
import { createHoverboard } from 'vue-hoverboard'
import AppModal from './AppModal.vue'

setup((app) => {
  app.use(createHoverboard({ presentations: { modal: AppModal } }))
})
```

The story puts the component into the frame:

```ts
// OrderButton.stories.ts
import { defineSurface, SurfaceHost } from 'vue-hoverboard'
import OrderButton from './OrderButton.vue'
import SurfaceFrame from './SurfaceFrame.vue'

const surface = defineSurface(SurfaceFrame, { presentation: 'modal', presentationProps: { title: 'A story' } })

export default { component: OrderButton }

export const InAModal = {
  render: () => ({
    components: { OrderButton, SurfaceHost },
    setup: () => ({ surface }),
    template: '<SurfaceHost :surface :open="true"><OrderButton /></SurfaceHost>'
  })
}
```

- With `presentation: false` there is no window around the component, and it still has its context.
- The same host works in a unit test. Its event `result` says how the component has answered.
- A component that stands in a page too needs none of this when it asks with
  [`{ optional: true }`](../README.md#in-the-page).

## A page that opens a surface

The test clicks, and the real surface opens. Then it answers for the user: `stack` has every open surface, and the last one is
on top. This one is for the page [with the button "Filters"](../README.md#the-first-surface):

```ts
import { expect, it } from 'vitest'
import { createApp } from 'vue'
import { createHoverboard, useSurfaces } from 'vue-hoverboard'
import App from './App.vue'

it('shows how many sizes are chosen', async () => {
  const page = document.createElement('div')
  createApp(App).use(createHoverboard()).mount(page)
  const button = page.querySelector('button')

  button?.click()
  useSurfaces().stack.value.at(-1)?.resolve(['S', 'M'])
  await expect.poll(() => button?.textContent).toBe('Filters (2)')
})
```

- `dismiss('user')` in place of `resolve()` is a user who gives up.
- The content of the entry says what has opened, and with which props: `stack.value.at(-1)?.content.props`.
- The code of a lazy component does not have to be there. The surface is in `stack` at once.
- With Vue Test Utils the plugin goes into `global.plugins` of `mount()`. In a test in a Nuxt app the module has installed it.
- Outside of a component, `useSurfaces()` finds the app that came last. Unmount each app after its test.
