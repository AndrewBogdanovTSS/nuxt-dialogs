<script setup lang="ts">
import { LazyColorPicker } from '#components'
import source from './hooks.vue?raw&highlight'

const colors = defineSurface(LazyColorPicker, { presentation: 'modal', presentationProps: { title: 'Choose a color' } })
const { result, show } = useResult()
const log = ref<string[]>([])

// Each surface of the app, whoever opens it. An app would send this to its analytics.
const { hook } = useNuxtApp()
const stops = [
  hook('surface:open', ({ content }) => {
    log.value.push(`surface:open, ${String(content.presentation?.props?.title)}`)
  }),
  hook('surface:close', ({ content }, ended) => {
    log.value.push(`surface:close, ${String(content.presentation?.props?.title)}, ${ended.status === 'resolved' ? 'resolved' : ended.reason}`)
  })
]
onBeforeUnmount(() => {
  for (const stop of stops) stop()
})
</script>

<template>
  <ExamplePage title="Hooks" :result :sources="{ 'hooks.vue': source }">
    <p>
      Nuxt calls <code>surface:open</code> and <code>surface:close</code> once for each surface, in the browser only. In an app without Nuxt
      they are the options <code>onOpen</code> and <code>onClose</code> of <code>createHoverboard()</code>.
    </p>
    <button class="button-main" @click="show(colors.open({ colors: ['Red', 'Green'] }))">
      Choose a color
    </button>
    <p>What the hooks have heard since you came to this page:</p>
    <ol class="list-decimal pl-6">
      <li v-for="(line, index) in log" :key="index">
        {{ line }}
      </li>
      <li v-if="log.length === 0" class="list-none">
        Nothing yet
      </li>
    </ol>
  </ExamplePage>
</template>
