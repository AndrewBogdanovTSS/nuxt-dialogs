<script setup lang="ts">
import { LazyWhereTo } from '#components'
import type { SurfaceResult } from 'vue-hoverboard'
import whereTo from '../../components/WhereTo.vue?raw&highlight'
import source from './navigation.vue?raw&highlight'

const presentationProps = { title: 'Where to?' }
const closes = defineSurface(LazyWhereTo, { presentation: 'modal', presentationProps })
const stays = defineSurface(LazyWhereTo, { presentation: 'sidePanel', presentationProps, closeOnNavigation: false })
// The page goes away together with the surface, so what `open()` returned has to wait outside of it
const result = useState<SurfaceResult | 'waiting' | undefined>('navigation-result', () => undefined)
const show = async (answer: Promise<SurfaceResult>) => {
  result.value = 'waiting'
  result.value = await answer
}
</script>

<template>
  <ExamplePage title="Navigation" :result :sources="{ 'navigation.vue': source, 'WhereTo.vue': whereTo }">
    <p>
      A new path closes the surfaces that were open before, with the reason <code>navigation</code>. A new query or hash closes nothing.
      Open one, go to another page from inside it, and come back here to see how it ended.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(closes.open())">
        One that closes
      </button>
      <button class="button" @click="show(stays.open())">
        One that stays
      </button>
    </div>
  </ExamplePage>
</template>
