<script setup lang="ts">
import { LazyColorPicker, LazyConfirmDelete } from '#components'
import colorPicker from '../../components/ColorPicker.vue?raw'
import source from './result.vue?raw'

const colors = defineSurface(LazyColorPicker, { presentation: 'modal', presentationProps: { title: 'Choose a color' } })
const confirm = defineSurface(LazyConfirmDelete, {
  presentation: 'alert',
  presentationProps: { title: 'Delete the address?', describedBy: 'delete-text' }
})
const chosen = ref('nothing yet')
const { result, show } = useResult()

const choose = async () => {
  const answer = colors.open({ colors: ['Red', 'Green', 'Blue'] })
  void show(answer)
  const ended = await answer
  // The value has the type that the component emits, and only after this check
  if (ended.status === 'resolved') chosen.value = ended.value.toLowerCase()
}
const after = (action: () => void) => {
  void choose()
  setTimeout(action, 1000)
}
const replace = () => void confirm.open({ name: 'Mariahilfer Strasse 1' }, { mode: 'replace' })
</script>

<template>
  <ExamplePage title="Result" :result :sources="{ 'result.vue': source, 'ColorPicker.vue': colorPicker }">
    <p>
      <code>open()</code> gives a promise. It never throws: a surface ends as <code>resolved</code> with a value, or as <code>dismissed</code>
      with a reason. You chose: <strong>{{ chosen }}</strong>. The picker is {{ colors.isOpen ? 'open' : 'closed' }}.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="choose">
        Choose a color
      </button>
      <button class="button" @click="show(confirm.open({ name: 'Mariahilfer Strasse 1' }))">
        An answer without a value
      </button>
      <button class="button" @click="after(colors.close)">
        Close it after a second
      </button>
      <button class="button" @click="after(replace)">
        Replace it after a second
      </button>
    </div>
    <p>
      Two more reasons have pages of their own: <NuxtLink class="text-teal-800 underline" to="/features/error">
        error
      </NuxtLink> and <NuxtLink class="text-teal-800 underline" to="/features/navigation">
        navigation
      </NuxtLink>.
    </p>
  </ExamplePage>
</template>
