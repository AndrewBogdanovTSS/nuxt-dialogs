<script setup lang="ts">
import { defineSurface } from 'vue-hoverboard'
import Help from './Help.vue'

defineProps<{ title: string, side?: 'left' | 'right' }>()

const help = defineSurface(Help, { presentation: 'modal', presentationProps: { size: 'lg' } })
</script>

<template>
  <!-- Without `defineSlots()` the type of the slot comes from here -->
  <aside :aria-label="title" :class="side">
    <slot :is-helping="help.isOpen" />
  </aside>
</template>
