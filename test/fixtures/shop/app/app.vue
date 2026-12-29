<script setup lang="ts">
import { LazyConfirm, LazyNotice } from '#components'

const confirm = defineSurface(LazyConfirm)
const notice = defineSurface(LazyNotice, { presentation: 'modal' })
const answer = ref('none')
const { open } = useSurfaces()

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
  <button id="ask-by-name" @click="open('confirm', { message: 'By name?' })">
    Ask by name
  </button>
  <button id="show-by-name" @click="open('notice')">
    Show by name
  </button>
  <ByImport />
  <output>{{ answer }}</output>
</template>
