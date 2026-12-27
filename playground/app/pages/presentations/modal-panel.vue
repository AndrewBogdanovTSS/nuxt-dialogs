<script setup lang="ts">
import { LazyShopFilters } from '#components'
import appPanel from '~/components/AppPanel.vue?raw'
import baseDialog from '~/components/BaseDialog.vue?raw'
import rekaModal from '~/components/RekaModal.vue?raw'
import rekaPanel from '~/components/RekaPanel.vue?raw'
import shopFilters from '~/components/ShopFilters.vue?raw'
import source from './modal-panel.vue?raw'

const presentationProps = { title: 'Filters' }
const native = defineSurface(LazyShopFilters, { presentation: 'panel', presentationProps })
const reka = defineSurface(LazyShopFilters, { presentation: 'rekaPanel', presentationProps })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Modal panel" :result
    :facts="{
      Element: '<dialog> with showModal(), or DialogContent of reka-ui',
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'modal-panel.vue': source, 'AppPanel.vue': appPanel, 'BaseDialog.vue': baseDialog, 'RekaPanel.vue': rekaPanel, 'RekaModal.vue': rekaModal, 'ShopFilters.vue': shopFilters }"
  >
    <p>
      A modal at the side of the screen, for something long such as the filters of a shop on a phone.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(native.open({ sizes: ['M'] }))">
        Filter the clothes
      </button>
      <button class="button" @click="show(reka.open({ sizes: ['M'] }))">
        The same with reka-ui
      </button>
    </div>
  </ExamplePage>
</template>
