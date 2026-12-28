<script setup lang="ts">
import { LazyShopFilters } from '#components'
import appPanel from '../../components/AppPanel.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import shopFilters from '../../components/ShopFilters.vue?raw&highlight'
import source from './panel.vue?raw&highlight'

const presentationProps = { title: 'Filters' }
const dialog = defineSurface(LazyShopFilters, { presentation: 'panel', presentationProps })
const { element } = useAppConfig()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Panel" :result
    :facts="{
      Element: element,
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'panel.vue': source, 'AppPanel.vue': appPanel, 'BaseDialog.vue': baseDialog, 'ShopFilters.vue': shopFilters }"
  >
    <p>
      A modal at the side of the screen, for something long such as the filters of a shop on a phone.
    </p>
    <button class="button-main" @click="show(dialog.open({ sizes: ['M'] }))">
      Filter the clothes
    </button>
  </ExamplePage>
</template>
