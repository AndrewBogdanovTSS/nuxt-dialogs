<script setup lang="ts">
import { LazySlowForm } from '#components'
import appSkeleton from '../../components/AppSkeleton.vue?raw&highlight'
import slowForm from '../../components/SlowForm.vue?raw&highlight'
import source from './loading.vue?raw&highlight'

const presentationProps = { title: 'Pick a city' }
const ways = {
  'Wait for the content': defineSurface(LazySlowForm, { presentation: 'modal', presentationProps }),
  'Show a skeleton': defineSurface(LazySlowForm, { presentation: 'skeleton', presentationProps, whileLoading: 'show' }),
  'Hold a size': defineSurface(LazySlowForm, { presentation: 'modal', presentationProps, whileLoading: { minHeight: 220 } }),
  'Hold the size md': defineSurface(LazySlowForm, { presentation: 'modal', presentationProps, whileLoading: 'md' })
}
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Loading" :result :sources="{ 'loading.vue': source, 'SlowForm.vue': slowForm, 'AppSkeleton.vue': appSkeleton }">
    <p>
      The form needs one and a half seconds for its data. By default the window waits for it and comes in at its full size, so the button
      has to say that something happens. The other three show the window at once. The size <code>md</code> has its numbers in
      <code>nuxt.config.ts</code>, one for each presentation.
    </p>
    <div class="flex flex-wrap gap-3">
      <!-- The page stays usable while a surface loads, so a second click must not open a second one -->
      <button
        v-for="(surface, name, index) in ways" :key="name" :class="index === 0 ? 'button-main' : 'button'"
        :aria-disabled="surface.isLoading" @click="surface.isLoading || show(surface.open())"
      >
        {{ surface.isLoading ? 'Loading' : name }}
      </button>
    </div>
  </ExamplePage>
</template>
