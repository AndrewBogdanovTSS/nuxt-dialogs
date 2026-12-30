<script setup lang="ts">
/** The links of one category. */
import type { Category } from '../categories'

defineProps<{ category: Category }>()
defineEmits<{ resolve: [title: string], dismiss: [] }>()
</script>

<template>
  <div class="grid grid-cols-2 gap-6 p-6 lg:grid-cols-4">
    <div v-for="group in category.groups" :key="group.title">
      <h2 class="text-sm text-dim">
        {{ group.title }}
      </h2>
      <ul class="mt-1">
        <li v-for="{ title, to } in group.links" :key="title">
          <!-- It closes the menu itself: when only the query changes, the package does not. With Ctrl it opens a tab, and the menu stays. -->
          <NuxtLink :to class="link block py-1" @click.exact="$emit('resolve', title)">
            {{ title }}
          </NuxtLink>
        </li>
      </ul>
    </div>
  </div>
</template>
