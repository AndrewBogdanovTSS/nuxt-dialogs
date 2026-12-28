<script setup lang="ts">
import { LazySpringOffer } from '#components'
import appBanner from '../../components/AppBanner.vue?raw&highlight'
import springOffer from '../../components/SpringOffer.vue?raw&highlight'
import source from './banner.vue?raw&highlight'

const offer = defineSurface(LazySpringOffer, {
  presentation: 'banner',
  presentationProps: { title: 'Spring sale' },
  // Outside the order of the others, and on every page until somebody closes it
  mode: 'detached',
  closeOnNavigation: false
})
const { closeTop } = useSurfaces()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Banner" :result
    :facts="{
      Element: '<aside> with a label',
      Role: 'complementary',
      Focus: 'Stays on the page. Tab reaches the banner after everything else',
      Keys: 'None of its own. It is no dialog, so Escape does nothing'
    }"
    :sources="{ 'banner.vue': source, 'AppBanner.vue': appBanner, 'SpringOffer.vue': springOffer }"
  >
    <p>
      A message that waits until somebody has time for it. Show it, go to another page and open a dialog there: the banner stays
      through all of that. Closing the top surface does not close it either, because a detached one is never the top.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(offer.open())">
        Show the offer
      </button>
      <button class="button" @click="closeTop()">
        Close the top surface
      </button>
    </div>
  </ExamplePage>
</template>
