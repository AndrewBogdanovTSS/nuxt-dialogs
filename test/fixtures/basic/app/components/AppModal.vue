<script setup lang="ts">
import { LazyConfirm } from '#components'

defineProps<{ size?: 'md' | 'lg' }>()
const { presentation } = useSurfaceContext()
// Its own type must not depend on the props that it gives to another window
const sure = defineSurface(LazyConfirm, { presentation: 'panel', presentationProps: { side: 'left' } })
</script>

<template>
  <div class="modal" :data-name="presentation" :data-size="size" :inert="sure.isOpen">
    <slot />
  </div>
</template>

<style>
.modal { position: fixed; inset: 0; }
</style>
