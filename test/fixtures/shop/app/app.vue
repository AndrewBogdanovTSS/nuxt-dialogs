<script setup lang="ts">
import { LazyConfirm, LazyNotice } from '#components'

const confirm = defineDialog(LazyConfirm)
const notice = defineDialog(LazyNotice, { presentation: 'modal' })
const answer = ref('none')

const ask = async () => {
  const result = await confirm.open({ message: 'Delete?' })
  answer.value = result.status === 'resolved' ? String(result.value) : result.reason
}
</script>

<template>
  <button id="ask" @click="ask">
    Ask
  </button>
  <button id="show" @click="notice.open()">
    Show
  </button>
  <output>{{ answer }}</output>
</template>
