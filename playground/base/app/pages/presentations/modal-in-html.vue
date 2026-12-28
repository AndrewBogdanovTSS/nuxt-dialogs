<script setup lang="ts">
import { AddressForm } from '#components'
import appModal from '../../components/AppModal.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import source from './modal-in-html.vue?raw&highlight'

// Not lazy: the page needs its code at once
const addressForm = defineSurface(AddressForm, { presentation: 'modal', presentationProps: { title: 'Delivery address' } })
const isOpen = ref(true)
const result = shallowRef()
</script>

<template>
  <ExamplePage
    title="A modal in the first HTML" :result="isOpen ? 'waiting' : result"
    :sources="{ 'modal-in-html.vue': source, 'AppModal.vue': appModal, 'BaseDialog.vue': baseDialog }"
  >
    <p>
      The server sends this page with the dialog open, so it is visible before any script runs. After the hydration it becomes modal:
      the focus goes into it, and the page behind waits.
    </p>
    <button class="button-main" @click="isOpen = true">
      Open it again
    </button>
    <SurfaceHost v-model:open="isOpen" :surface="addressForm" :props="{ city: 'Vienna' }" @result="result = $event" />
  </ExamplePage>
</template>
