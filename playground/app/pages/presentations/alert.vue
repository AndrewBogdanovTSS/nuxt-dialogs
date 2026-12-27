<script setup lang="ts">
import { LazyConfirmDelete } from '#components'
import appAlert from '~/components/AppAlert.vue?raw'
import baseDialog from '~/components/BaseDialog.vue?raw'
import confirmDelete from '~/components/ConfirmDelete.vue?raw'
import rekaAlert from '~/components/RekaAlert.vue?raw'
import rekaModal from '~/components/RekaModal.vue?raw'
import source from './alert.vue?raw'

const presentationProps = { title: 'Delete the address?', describedBy: 'delete-text' }
const native = defineSurface(LazyConfirmDelete, { presentation: 'alert', presentationProps })
const reka = defineSurface(LazyConfirmDelete, { presentation: 'rekaAlert', presentationProps })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Alert" :result
    :facts="{
      Element: '<dialog> with showModal(), or DialogContent of reka-ui',
      Role: 'alertdialog',
      Focus: 'Starts at the safe answer, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape is the safe answer'
    }"
    :sources="{ 'alert.vue': source, 'AppAlert.vue': appAlert, 'BaseDialog.vue': baseDialog, 'RekaAlert.vue': rekaAlert, 'RekaModal.vue': rekaModal, 'ConfirmDelete.vue': confirmDelete }"
  >
    <p>
      A question that wants an answer before something is gone. A screen reader reads the question at once, and a click outside does nothing.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(native.open({ name: 'Mariahilfer Strasse 1' }))">
        Delete the address
      </button>
      <button class="button" @click="show(reka.open({ name: 'Mariahilfer Strasse 1' }))">
        The same with reka-ui
      </button>
    </div>
  </ExamplePage>
</template>
