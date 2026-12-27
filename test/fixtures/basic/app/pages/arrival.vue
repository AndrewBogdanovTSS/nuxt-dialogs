<script lang="ts">
import { LazyConfirm } from '#components'

const hello = defineSurface(LazyConfirm, { presentation: false })
</script>

<script setup lang="ts">
onMounted(() => {
  void hello.open({ message: 'hello' })
})
</script>

<template>
  <h1>Arrival</h1>
</template>
