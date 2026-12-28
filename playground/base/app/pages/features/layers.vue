<script setup lang="ts">
import { LazyBrandContact, LazyBrandWelcome } from '#components'
import appCard from '../../components/BrandCard.vue?raw&highlight'
import layerCard from '../../../layers/brand/app/components/BrandCard.vue?raw&highlight'
import layerConfig from '../../../layers/brand/nuxt.config.ts?raw&highlight'
import source from './layers.vue?raw&highlight'

const presentation = 'brandCard'
const welcome = defineSurface(LazyBrandWelcome, { presentation, presentationProps: { title: 'Welcome' } })
const contact = defineSurface(LazyBrandContact, { presentation, presentationProps: { title: 'Contact' } })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Layers" :result
    :sources="{ 'layers.vue': source, 'layers/brand/nuxt.config.ts': layerConfig, 'BrandCard.vue in the layer': layerCard, 'BrandCard.vue in the app': appCard }"
  >
    <p>
      A Nuxt layer brings surfaces and presentations like any other component. Here it brings two surfaces and the card around them. The app
      has its own card and its own welcome with the same names, and those win. The contact still comes from the layer, in the card of the app.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(welcome.open())">
        Welcome
      </button>
      <button class="button" @click="show(contact.open())">
        Contact
      </button>
    </div>
  </ExamplePage>
</template>
