<script setup lang="ts">
import { LazyCardForm } from '#components'
import appTooltip from '../../components/AppTooltip.vue?raw&highlight'
import cardForm from '../../components/CardForm.vue?raw&highlight'
import infoTip from '../../components/InfoTip.vue?raw&highlight'
import atElement from '../../composables/useAtElement.ts?raw&highlight'
import source from './tooltip.vue?raw&highlight'

const payment = defineSurface(LazyCardForm, { presentation: 'modal', presentationProps: { title: 'Pay by card' } })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Tooltip" :result
    :facts="{
      Element: '<div popover>. Its button has aria-describedby',
      Role: 'tooltip',
      Focus: 'Stays on the button',
      Keys: 'Escape dismisses it, and nothing around it'
    }"
    :sources="{ 'tooltip.vue': source, 'InfoTip.vue': infoTip, 'AppTooltip.vue': appTooltip, 'useAtElement.ts': atElement, 'CardForm.vue': cardForm }"
  >
    <p>
      A hint for a control, for the mouse and for the keyboard. It is detached, so a dialog below it stays the top one.
    </p>
    <p class="flex items-center gap-2">
      Delivery on Saturday
      <InfoTip label="When on Saturday?" text="Between 9 and 13, in Vienna only." />
    </p>
    <p>
      In a modal it works in the same way. Escape closes the hint first, and then the modal.
    </p>
    <button class="button-main" @click="show(payment.open())">
      Pay by card
    </button>
  </ExamplePage>
</template>
