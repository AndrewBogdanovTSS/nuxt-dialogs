<script setup lang="ts">
import { LazyAddressForm } from '#components'
import base from '~/components/BaseModal.vue?raw'
import form from '~/components/AddressForm.vue?raw'
import modal from '~/components/AppModal.vue?raw'
import panel from '~/components/AppPanel.vue?raw'
import source from './independent.vue?raw'
import { breakpoints } from '~~/breakpoints'

const addressForm = defineDialog(LazyAddressForm, {
  presentation: { base: 'panel', lg: 'modal' },
  presentationProps: { 'aria-label': 'Delivery address' }
})
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Independent components" :result
    :sources="{ 'independent.vue': source, 'AppPanel.vue': panel, 'AppModal.vue': modal, 'BaseModal.vue': base, 'AddressForm.vue': form }"
  >
    <p>
      Two components that know nothing of each other: a panel at the side of a narrow screen, and a modal from {{ breakpoints.lg }} pixels on.
      The width chooses one when the dialog opens.
    </p>
    <p>
      Open it, type something and change the width of the window past {{ breakpoints.lg }} pixels. The panel stays a panel, with what you typed.
      Only the form inside follows the width, because its own classes do. The next dialog that you open is a modal.
    </p>
    <button class="button-main" @click="show(addressForm.open({ city: 'Vienna' }))">
      Edit the address
    </button>
  </ExamplePage>
</template>
