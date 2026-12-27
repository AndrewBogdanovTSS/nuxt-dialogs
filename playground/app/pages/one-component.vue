<script setup lang="ts">
import { LazyAddressForm } from '#components'
import adaptive from '~/components/AppAdaptive.vue?raw'
import base from '~/components/BaseModal.vue?raw'
import form from '~/components/AddressForm.vue?raw'
import source from './one-component.vue?raw'
import { breakpoints } from '~~/breakpoints'

const addressForm = defineDialog(LazyAddressForm, { presentationProps: { 'aria-label': 'Delivery address' } })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="One component" :result
    :sources="{ 'one-component.vue': source, 'AppAdaptive.vue': adaptive, 'BaseModal.vue': base, 'AddressForm.vue': form }"
  >
    <p>
      The default. One component stands around the dialog, and its CSS gives it another look on another screen:
      a sheet at the bottom of a narrow one, a modal in the middle of a wide one.
    </p>
    <p>
      Open it, type something and change the width of the window past {{ breakpoints.lg }} pixels. The look changes at once, and what you typed stays.
    </p>
    <button class="button-main" @click="show(addressForm.open({ city: 'Vienna' }))">
      Edit the address
    </button>
  </ExamplePage>
</template>
