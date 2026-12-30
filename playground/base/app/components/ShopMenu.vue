<script setup lang="ts">
/** All categories, for a screen that has no room for a row of them. */
import type { Category } from '../categories'

defineProps<{ categories: Category[] }>()
defineEmits<{ resolve: [title: string], dismiss: [] }>()
</script>

<template>
  <nav aria-label="Shop" class="divide-y divide-line">
    <details v-for="category in categories" :key="category.title" name="category">
      <summary class="cursor-pointer px-6 py-4 font-medium focus-visible:-outline-offset-2">
        {{ category.title }}
      </summary>
      <NuxtLink :to="category.to" class="link px-6" @click.exact="$emit('resolve', category.title)">
        All for {{ category.title }}
      </NuxtLink>
      <CategoryLinks :category @resolve="$emit('resolve', $event)" />
    </details>
  </nav>
</template>
