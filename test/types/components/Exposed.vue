<script setup lang="ts">
import { defineSurface } from 'vue-hoverboard'
import type { Surface } from 'vue-hoverboard'
import Help from './Help.vue'

defineProps<{ title: string }>()
// What a window exposes is a part of its type, so the surface needs a type of its own here
const help: Surface = defineSurface(Help, { presentationProps: { title: 'Help' } })
defineExpose({ help })
</script>

<template>
  <div :aria-label="title">
    <slot />
  </div>
</template>
