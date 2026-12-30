<script setup lang="ts">
/** The links are in the HTML of the server. Their code waits until somebody touches them. */
import type { Category } from '../categories'

defineProps<{ category: Category }>()
defineEmits<{ resolve: [title: string], dismiss: [] }>()
</script>

<template>
  <LazyCategoryLinks hydrate-on-interaction :category @resolve="$emit('resolve', $event)" />
</template>
