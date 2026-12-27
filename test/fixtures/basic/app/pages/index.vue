<script lang="ts">
import { LazyAddressForm, LazyConfirm } from '#components'

// At module level: on the server, all requests share it
const confirm = defineDialog(LazyConfirm)
const oneComponent = defineDialog(LazyAddressForm)
const independent = defineDialog(LazyAddressForm, { presentation: { base: 'panel', lg: 'modal' } })
</script>

<script setup lang="ts">
const here = defineDialog(resolveComponent('Confirm') as typeof LazyConfirm)
const { open, closeTop, closeAll, stack } = useDialogs()
const answer = ref('none')

const ask = async () => {
  const result = await confirm.open({ message: 'Delete?' })
  answer.value = result.status === 'resolved' ? String(result.value) : result.reason
}
const edit = async (form: typeof independent) => {
  const result = await form.open()
  answer.value = result.status === 'resolved' ? result.value : result.reason
}
const askHere = async () => {
  const result = await here.open({ message: 'Here?' })
  answer.value = result.status === 'resolved' ? `here ${result.value}` : result.reason
}
</script>

<template>
  <main>
    <button id="ask" @click="ask">
      Ask
    </button>
    <button id="ask-here" @click="askHere">
      Ask here
    </button>
    <button id="loose" @click="open(LazyConfirm, { message: 'Loose?' })">
      Open without a definition
    </button>
    <button id="one" @click="edit(oneComponent)">
      One component
    </button>
    <button id="two" @click="edit(independent)">
      Independent components
    </button>
    <button id="close-top" @click="closeTop">
      Close the top one
    </button>
    <button id="close" @click="closeAll">
      Close all
    </button>
    <output>{{ answer }}</output>
    <i>{{ stack.length }}</i>
    <div id="place">
      <DialogHost :dialog="here" />
    </div>
  </main>
</template>
