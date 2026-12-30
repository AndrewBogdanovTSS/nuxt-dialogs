<script setup lang="ts">
import appToast from '../../components/AppToast.vue?raw&highlight'
import appToasts from '../../components/AppToasts.vue?raw&highlight'
import toastText from '../../components/ToastText.vue?raw&highlight'
import surfaces from '../../surfaces?raw&highlight'
import source from './toast.vue?raw&highlight'

const files = ref(['Invoice', 'Contract', 'Photo', 'Letter', 'Recipe'])
const { result, show } = useResult()

const remove = async (name: string) => {
  const before = files.value
  files.value = before.filter((file) => file !== name)
  const answer = toast.open({ text: `${name} is deleted`, action: 'Undo' }, { presentationProps: { seconds: 10 } })
  void show(answer)
  // Only the button gives a value. Everything else, the time too, means that nobody wants it back
  if ((await answer).status === 'resolved') files.value = before.filter((file) => file === name || files.value.includes(file))
}
</script>

<template>
  <ExamplePage
    title="Toast" :result
    :facts="{
      Element: '<div> in a region that is always in the page',
      Role: 'log',
      Focus: 'Stays on the page. Tab reaches the toasts after everything else',
      Keys: 'None of its own'
    }"
    :sources="{ 'toast.vue': source, 'AppToast.vue': appToast, 'AppToasts.vue': appToasts, 'ToastText.vue': toastText, 'app/surfaces.ts': surfaces }"
  >
    <p>
      A message that nobody has to answer. Three stand there at once, and the next ones wait. The time stops while the mouse or the focus
      is on a toast, while the tab is in the background, and while a modal dialog is open.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(toast.open({ text: 'Your changes are saved' }))">
        Save
      </button>
      <button class="button" @click="show(toast.open({ text: 'You are offline' }, { presentationProps: { seconds: 0 } }))">
        Stay until it is closed
      </button>
      <button class="button" @click="sizeGuide.open()">
        Open a dialog
      </button>
    </div>
    <ul class="flex flex-wrap gap-3">
      <li v-for="name in files" :key="name">
        <button class="button" type="button" @click="remove(name)">
          Delete {{ name }}
        </button>
      </li>
    </ul>
  </ExamplePage>
</template>
