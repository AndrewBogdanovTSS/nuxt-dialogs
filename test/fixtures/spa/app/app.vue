<script setup lang="ts">
import { LazyNotice } from '#components'

const notice = defineSurface(LazyNotice)
const status = ref('none')
const show = async (closeOnBack = false) => {
  const result = await notice.open({}, { closeOnBack })
  status.value = result.status === 'resolved' ? 'resolved' : result.reason
}
</script>

<template>
  <button id="show" @click="show()">
    Show
  </button>
  <button id="back" @click="show(true)">
    One that Back closes
  </button>
  <button id="query" @click="navigateTo('/?step=1')">
    A new query
  </button>
  <button id="path" @click="navigateTo('/there')">
    A new path
  </button>
  <output>{{ status }}</output>
</template>
