<script lang="ts">
import { LazyConfirm } from '#components'

const sorry = defineSurface(LazyConfirm, { presentation: false })
</script>

<script setup lang="ts">
onMounted(() => {
  void sorry.open({ message: 'sorry' })
})
</script>

<template>
  <button id="recover" @click="clearError({ redirect: '/slow' })">
    Recover
  </button>
</template>
