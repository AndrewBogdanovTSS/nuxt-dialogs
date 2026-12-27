<script setup lang="ts">
import { LazyShopFilters } from '#components'
import appPanel from '../../components/AppPanel.vue?raw'
import baseDialog from '~/components/BaseDialog.vue?raw'
import shopFilters from '../../components/ShopFilters.vue?raw'
import source from './modal-panel.vue?raw'

const presentationProps = { title: 'Filters' }
const dialog = defineSurface(LazyShopFilters, { presentation: 'panel', presentationProps })
const { element } = useAppConfig()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Modal panel" :result
    :facts="{
      Element: element,
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'modal-panel.vue': source, 'AppPanel.vue': appPanel, 'BaseDialog.vue': baseDialog, 'ShopFilters.vue': shopFilters }"
  >
    <p>
      A modal at the side of the screen, for something long such as the filters of a shop on a phone.
    </p>
    <button class="button-main" @click="show(dialog.open({ sizes: ['M'] }))">
      Filter the clothes
    </button>
  </ExamplePage>
</template>
