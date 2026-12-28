<script setup lang="ts">
import { LazyDeliveryHelp } from '#components'
import appSidePanel from '../../components/AppSidePanel.vue?raw&highlight'
import deliveryHelp from '../../components/DeliveryHelp.vue?raw&highlight'
import source from './side-panel.vue?raw&highlight'

const help = defineSurface(LazyDeliveryHelp, { presentation: 'sidePanel', presentationProps: { title: 'Help' } })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Side panel" :result
    :facts="{
      Element: '<dialog> with show()',
      Role: 'dialog',
      Focus: 'Goes to the first control, can leave, and returns to the button',
      Keys: 'Escape dismisses it while the focus is inside'
    }"
    :sources="{ 'side-panel.vue': source, 'AppSidePanel.vue': appSidePanel, 'DeliveryHelp.vue': deliveryHelp }"
  >
    <p>
      Something to read beside the page, such as help. It is not modal: the page stays bright, scrolls and can be used.
    </p>
    <label class="block max-w-60">
      Postcode
      <input class="field" name="postcode" autocomplete="postal-code">
    </label>
    <button class="button-main" @click="show(help.open())">
      What is this for?
    </button>
  </ExamplePage>
</template>
