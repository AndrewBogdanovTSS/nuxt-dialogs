<script setup lang="ts">
import { LazyAddressForm } from '#components'
import addressForm from '~/components/AddressForm.vue?raw'
import appAdaptive from '~/components/AppAdaptive.vue?raw'
import baseDialog from '~/components/BaseDialog.vue?raw'
import rekaAdaptive from '~/components/RekaAdaptive.vue?raw'
import rekaModal from '~/components/RekaModal.vue?raw'
import source from './adaptive.vue?raw'

const presentationProps = { title: 'Delivery address' }
const native = defineSurface(LazyAddressForm, { presentation: 'adaptive', presentationProps })
const reka = defineSurface(LazyAddressForm, { presentation: 'rekaAdaptive', presentationProps })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Adaptive" :result
    :facts="{
      Element: '<dialog> with showModal(), or DialogContent of reka-ui',
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'adaptive.vue': source, 'AppAdaptive.vue': appAdaptive, 'BaseDialog.vue': baseDialog, 'RekaAdaptive.vue': rekaAdaptive, 'RekaModal.vue': rekaModal, 'AddressForm.vue': addressForm }"
  >
    <p>
      What stands around every surface that names no presentation. One component whose CSS follows the width: a sheet at the bottom of a narrow screen, a modal in the middle of a wide one.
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
