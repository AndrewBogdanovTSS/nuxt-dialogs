<script setup lang="ts">
import { LazyAddressForm } from '#components'
import addressForm from '../../components/AddressForm.vue?raw&highlight'
import appAdaptive from '../../components/AppAdaptive.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import source from './adaptive.vue?raw&highlight'

const presentationProps = { title: 'Delivery address' }
const dialog = defineSurface(LazyAddressForm, { presentation: 'adaptive', presentationProps })
const { element } = useAppConfig()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Adaptive" :result
    :facts="{
      Element: element,
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'adaptive.vue': source, 'AppAdaptive.vue': appAdaptive, 'BaseDialog.vue': baseDialog, 'AddressForm.vue': addressForm }"
  >
    <p>
      What stands around every surface that names no presentation. One component whose CSS follows the width: a sheet at the bottom of a narrow screen, a modal in the middle of a wide one.
    </p>
    <button class="button-main" @click="show(dialog.open({ city: 'Vienna' }))">
      Edit the address
    </button>
  </ExamplePage>
</template>
