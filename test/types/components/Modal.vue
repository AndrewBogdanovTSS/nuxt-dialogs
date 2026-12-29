<script setup lang="ts">
import { computed } from 'vue'
import { defineSurface } from 'vue-hoverboard'
import Help from './Help.vue'

const { size = 'md' } = defineProps<{ title: string, size?: 'md' | 'lg' }>()
defineEmits<{ dismiss: [] }>()
defineSlots<{ default: () => unknown }>()

// A window can open a surface itself, and its type must not depend on that
const help = defineSurface(Help, { presentation: 'panel', presentationProps: { side: 'left' } })
const isBusy = computed(() => help.isOpen)
</script>

<template>
  <div :aria-label="title" :class="size">
    <slot />
    <button :disabled="isBusy" @click="help.open({}, { presentationProps: { title: 'Help' } })">
      ?
    </button>
  </div>
</template>
