<script setup lang="ts">
import { LazyAddressForm } from '#components'
import addressForm from '~/components/AddressForm.vue?raw'
import appModal from '~/components/AppModal.vue?raw'
import baseDialog from '~/components/BaseDialog.vue?raw'
import rekaCenter from '~/components/RekaCenter.vue?raw'
import rekaModal from '~/components/RekaModal.vue?raw'
import source from './modal.vue?raw'

const presentationProps = { title: 'Delivery address' }
const native = defineSurface(LazyAddressForm, { presentation: 'modal', presentationProps })
const reka = defineSurface(LazyAddressForm, { presentation: 'rekaModal', presentationProps })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Modal" :result
    :facts="{
      Element: '<dialog> with showModal(), or DialogContent of reka-ui',
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'modal.vue': source, 'AppModal.vue': appModal, 'BaseDialog.vue': baseDialog, 'RekaCenter.vue': rekaCenter, 'RekaModal.vue': rekaModal, 'AddressForm.vue': addressForm }"
  >
    <p>
      In the middle of the screen, for something that has to be done first. The page behind waits: nobody can click it, and it does not scroll.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(native.open({ city: 'Vienna' }))">
        Edit the address
      </button>
      <button class="button" @click="show(reka.open({ city: 'Vienna' }))">
        The same with reka-ui
      </button>
    </div>
  </ExamplePage>
</template>
