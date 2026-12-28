<script setup lang="ts">
import { LazyAddressForm } from '#components'
import addressForm from '../../components/AddressForm.vue?raw&highlight'
import appModal from '../../components/AppModal.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import source from './modal.vue?raw&highlight'

const presentationProps = { title: 'Delivery address' }
const dialog = defineSurface(LazyAddressForm, { presentation: 'modal', presentationProps })
const { element } = useAppConfig()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Modal" :result
    :facts="{
      Element: element,
      Role: 'dialog',
      Focus: 'Goes to the first field, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses, Enter saves'
    }"
    :sources="{ 'modal.vue': source, 'AppModal.vue': appModal, 'BaseDialog.vue': baseDialog, 'AddressForm.vue': addressForm }"
  >
    <p>
      In the middle of the screen, for something that has to be done first. The page behind waits: nobody can click it, and it does not scroll.
    </p>
    <button class="button-main" @click="show(dialog.open({ city: 'Vienna' }))">
      Edit the address
    </button>
  </ExamplePage>
</template>
