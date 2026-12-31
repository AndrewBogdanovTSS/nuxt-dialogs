<script setup lang="ts">
import type { Wrapper } from '../architecture'

/** Draws each part inside of the one before it. */
const { parts } = defineProps<{ parts: Wrapper[] }>()
const outer = computed(() => parts[0])
const inner = computed(() => parts.slice(1))
</script>

<template>
  <PartBox v-if="outer" :name="outer.name" :owner="outer.owner" :what="outer.what">
    <div v-if="inner.length > 0" class="mt-2 space-y-2">
      <WrapperBoxes :parts="inner" />
      <PartBox v-if="outer.beside" v-bind="outer.beside" />
    </div>
  </PartBox>
</template>
