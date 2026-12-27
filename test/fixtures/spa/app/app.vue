<script setup lang="ts">
import { LazyNotice } from '#components'

const notice = defineDialog(LazyNotice)
const status = ref('none')
const show = async () => {
  status.value = (await notice.open()).status
}
</script>

<template>
  <button id="show" @click="show">
    Show
  </button>
  <output>{{ status }}</output>
</template>
