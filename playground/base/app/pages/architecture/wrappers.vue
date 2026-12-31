<script setup lang="ts">
import { LazyElementPath, LazyElementPathWindow } from '#components'
import elementPath from '../../components/ElementPath.vue?raw&highlight'
import elementPathWindow from '../../components/ElementPathWindow.vue?raw&highlight'
import wrapperBoxes from '../../components/WrapperBoxes.vue?raw&highlight'
import source from './wrappers.vue?raw&highlight'
import type { Wrapper } from '../../architecture'

const surfaces = {
  modal: defineSurface(LazyElementPath, { presentation: 'modal', presentationProps: { title: 'Around this text' } }),
  none: defineSurface(LazyElementPathWindow, { presentation: false })
}
const { result, show } = useResult()

const hosts = { automatic: 'None', placed: '<SurfaceHost>', kept: '<SurfaceHost keep-mounted>' }
const host = ref<keyof typeof hosts>('automatic')
const windows = { modal: 'modal', none: 'false' }
const shown = ref<keyof typeof windows>('modal')

const stackHost: Wrapper = {
  name: 'StackHost', owner: 'package', what: 'Every open surface of this host, and those that still leave'
}
const above: Record<keyof typeof hosts, Wrapper[]> = {
  automatic: [
    { name: '<Teleport to="body">', owner: 'vue', what: 'Puts the surfaces at the end of the page' },
    { name: 'AutomaticHost', owner: 'package', what: 'Takes every surface that has no host in the page. It is there once for each app' },
    stackHost
  ],
  placed: [
    { name: '<SurfaceHost>', owner: 'package', what: 'Stands where you wrote it, so the surface sees what the page provides. Its slots go to your component' },
    stackHost
  ],
  kept: [
    { name: '<SurfaceHost keep-mounted>', owner: 'package', what: 'Stands where you wrote it, and its surface is in the HTML of the server too' },
    { name: 'KeptSurface', owner: 'package', what: 'One surface, which stays in the page while it is closed' }
  ]
}
/** Where the surfaces go that stand at an element of this one: within reach of its focus trap. */
const within: Record<keyof typeof windows, Wrapper> = {
  modal: { name: 'StackHost', owner: 'package', what: 'The surfaces that stand at an element in here, such as a tooltip' },
  none: { name: '<Teleport> with a StackHost', owner: 'vue', what: 'Puts the surfaces that stand at an element in here into the root of your component' }
}
const around: Record<keyof typeof windows, Wrapper[]> = {
  modal: [
    { name: '<Suspense>', owner: 'vue', what: 'Waits for the code of the window' },
    { name: '<Transition name="surface">', owner: 'vue', what: 'Gives the classes for coming and leaving. v-show hides a closed surface, so it keeps its state while it leaves' },
    { name: 'AppModal', owner: 'app', what: 'The presentation: the element, its role, the focus and the look', beside: within.modal },
    { name: '<Suspense>', owner: 'vue', what: 'Waits for the code and the data of the content. By default the window waits with it' },
    { name: 'ElementPath', owner: 'app', what: 'Your component' }
  ],
  none: [
    { name: '<Suspense>', owner: 'vue', what: 'Waits for the code and the data of your component' },
    { name: '<Transition name="surface">', owner: 'vue', what: 'Gives the classes for coming and leaving. v-show hides a closed surface, so it keeps its state while it leaves' },
    { name: 'ElementPathWindow', owner: 'app', what: 'Your component, which brings its own window' }
  ]
}
const parts = computed<Wrapper[]>(() => [
  ...above[host.value],
  {
    name: 'SurfaceView',
    owner: 'package',
    what: 'One surface. It gives useSurfaceContext(), listens to resolve and dismiss, and catches an error before anybody has seen the surface',
    // With a window they are in its slot
    beside: shown.value === 'none' ? within.none : undefined
  },
  ...around[shown.value]
])
</script>

<template>
  <ExamplePage
    title="Wrappers" :result
    :sources="{ 'wrappers.vue': source, 'WrapperBoxes.vue': wrapperBoxes, 'ElementPath.vue': elementPath, 'ElementPathWindow.vue': elementPathWindow }"
  >
    <p>
      This is what stands around your component while it is open. Two things change it: the host that renders it, and
      its <code>presentation</code>.
    </p>
    <div class="flex flex-wrap gap-x-10 gap-y-4">
      <fieldset>
        <legend class="text-sm text-strong font-medium">
          Host in the page
        </legend>
        <label v-for="(label, value) in hosts" :key="value" class="mt-2 flex items-center gap-2 text-sm">
          <input v-model="host" type="radio" name="host" :value class="accent-primary"> {{ label }}
        </label>
      </fieldset>
      <fieldset>
        <legend class="text-sm text-strong font-medium">
          Presentation
        </legend>
        <label v-for="(label, value) in windows" :key="value" class="mt-2 flex items-center gap-2 text-sm">
          <input v-model="shown" type="radio" name="presentation" :value class="accent-primary"> {{ label }}
        </label>
      </fieldset>
    </div>
    <WrapperBoxes :parts="parts" data-drawing />
    <p>
      None of the wrappers is an element of the page. Open the real one, and it says which elements stand around it: those of your window,
      and those of the place where that is.
    </p>
    <button class="button-main" @click="show(surfaces[shown].open())">
      Open this one
    </button>
    <SurfaceHost v-if="host !== 'automatic'" :key="shown" :surface="surfaces[shown]" :keep-mounted="host === 'kept'" />

    <h2 class="pt-4 text-xl font-medium">
      What goes through them
    </h2>
    <div class="grid gap-4 text-sm md:grid-cols-2">
      <section class="border border-line rounded-md p-4">
        <h3 class="flex items-center gap-2 text-strong font-medium">
          <PageIcon name="arrow" class="rotate-90 text-lg text-primary" /> Down, to your components
        </h3>
        <ul class="mt-3 text-dim space-y-2">
          <li>The props of <code>open()</code> and of the host go to the content.</li>
          <li><code>presentationProps</code> go to the window.</li>
          <li>The slots of a <code>&lt;SurfaceHost&gt;</code> go to the content.</li>
          <li>
            <code>useSurfaceContext()</code> works in both: whether the surface is open, on top or loading, its place in the order, its
            anchor, and where the focus was before.
          </li>
        </ul>
      </section>
      <section class="border border-line rounded-md p-4">
        <h3 class="flex items-center gap-2 text-strong font-medium">
          <PageIcon name="arrow" class="text-lg text-primary -rotate-90" /> Up, to the stack
        </h3>
        <ul class="mt-3 text-dim space-y-2">
          <li>The event <code>resolve</code> of the content is the answer, with its value.</li>
          <li>The event <code>dismiss</code> of the content or of the window ends it without an answer.</li>
          <li>The functions <code>resolve</code> and <code>dismiss</code> of the context do the same from any depth.</li>
          <li>An error before the surface has shown ends it with the reason <code>error</code>.</li>
        </ul>
      </section>
    </div>
  </ExamplePage>
</template>
