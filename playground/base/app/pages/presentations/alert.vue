<script setup lang="ts">
import { LazyConfirmDelete } from '#components'
import appAlert from '../../components/AppAlert.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import confirmDelete from '../../components/ConfirmDelete.vue?raw&highlight'
import source from './alert.vue?raw&highlight'

const presentationProps = { title: 'Delete the address?', describedBy: 'delete-text' }
const dialog = defineSurface(LazyConfirmDelete, { presentation: 'alert', presentationProps })
const { element } = useAppConfig()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Alert" :result
    :facts="{
      Element: element,
      Role: 'alertdialog',
      Focus: 'Starts at the safe answer, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape is the safe answer'
    }"
    :sources="{ 'alert.vue': source, 'AppAlert.vue': appAlert, 'BaseDialog.vue': baseDialog, 'ConfirmDelete.vue': confirmDelete }"
  >
    <p>
      A question that wants an answer before something is gone. A screen reader reads the question at once, and a click outside does nothing.
    </p>
    <button class="button-main" @click="show(dialog.open({ name: 'Mariahilfer Strasse 1' }))">
      Delete the address
    </button>
  </ExamplePage>
</template>
