<script setup lang="ts">
import type { Owner } from '../architecture'

/** A box in the drawings of the architecture. The border and a word say whose part it is. */
defineProps<{ name: string, owner: Owner, what?: string }>()
const looks: Record<Owner, { label: string, border: string }> = {
  package: { label: 'vue-hoverboard', border: 'border-primary bg-primary/3' },
  vue: { label: 'Vue', border: 'border-dim border-dashed' },
  app: { label: 'your app', border: 'border-strong bg-accented/40' }
}
</script>

<template>
  <div class="min-w-0 border rounded-lg p-2 text-sm sm:p-3" :class="looks[owner].border" :data-part="name" :data-owner="owner">
    <p class="flex flex-wrap items-baseline gap-x-2">
      <strong class="break-words font-medium">{{ name }}</strong>
      <span class="text-xs text-dim">{{ looks[owner].label }}</span>
    </p>
    <p v-if="what" class="mt-1 text-dim leading-snug">
      {{ what }}
    </p>
    <slot />
  </div>
</template>
