<script setup lang="ts">
import { LazySlowForm } from '#components'
import appSkeleton from '../../components/AppSkeleton.vue?raw&highlight'
import slowForm from '../../components/SlowForm.vue?raw&highlight'
import source from './loading.vue?raw&highlight'

// The page stays usable while a surface loads, so a second click must not open a second one
const options = { presentationProps: { title: 'Pick a city' }, once: true }
const ways = {
  'Wait for the content': defineSurface(LazySlowForm, { ...options, presentation: 'modal' }),
  'Show a skeleton': defineSurface(LazySlowForm, { ...options, presentation: 'skeleton', whileLoading: 'show' }),
  'Hold a size': defineSurface(LazySlowForm, { ...options, presentation: 'modal', whileLoading: { minHeight: 220 } }),
  'Hold the size md': defineSurface(LazySlowForm, { ...options, presentation: 'modal', whileLoading: 'md' })
}
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Loading" :result :sources="{ 'loading.vue': source, 'SlowForm.vue': slowForm, 'AppSkeleton.vue': appSkeleton }">
    <p>
      The form needs one and a half seconds for its data. By default the window waits for it and comes in at its full size, so the button
      has to say that something happens. A second click on it opens nothing, because of <code>once</code>. The other three show the window
      at once. The size <code>md</code> has its numbers in <code>nuxt.config.ts</code>, one for each presentation.
    </p>
    <div class="flex flex-wrap gap-3">
      <button
        v-for="(surface, name, index) in ways" :key="name" :class="index === 0 ? 'button-main' : 'button'"
        :aria-disabled="surface.isLoading" @click="show(surface.open())"
      >
        {{ surface.isLoading ? 'Loading' : name }}
      </button>
    </div>
  </ExamplePage>
</template>
