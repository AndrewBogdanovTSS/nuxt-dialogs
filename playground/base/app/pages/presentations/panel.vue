<script setup lang="ts">
import { LazyShopFilters } from '#components'
import appPanel from '../../components/AppPanel.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import shopFilters from '../../components/ShopFilters.vue?raw&highlight'
import source from './panel.vue?raw&highlight'
import { breakpoints } from '../../../breakpoints'

const filters = defineSurface(LazyShopFilters, {
  presentation: 'panel',
  presentationProps: { title: 'Filters', position: { base: 'bottom', lg: 'right' } }
})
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
      A modal at the side of the screen, for something long such as the filters of a shop. This one comes from the bottom of a narrow
      screen, and from the right of one with {{ breakpoints.lg }} pixels or more. That is CSS only, so it changes while it is open too.
    </p>
    <p>
      The header and the footer stay where they are, and what is between them scrolls. <code>open()</code> can ask for another side and
      another size.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(filters.open({ sizes: ['M'] }))">
        Filter the clothes
      </button>
      <button class="button" @click="show(filters.open({}, { presentationProps: { position: 'left', size: 'lg' } }))">
        From the left, and larger
      </button>
    </div>
  </ExamplePage>
</template>
