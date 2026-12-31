<script setup lang="ts">
/** What is in the menu of a chapter: a link to the chapter on the first page, and one to each of its examples. */
import type { Chapter } from '../chapters'

defineProps<{ chapter: Chapter }>()
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <!-- Its own scrollbar, for a phone on its side -->
  <div class="max-h-[calc(100dvh-var(--top))] overflow-y-auto py-4 column sm:py-6">
    <NuxtLink :to="`/#${chapter.id}`" class="group inline-flex items-center gap-2 px-3 text-lg text-strong font-heading" @click.exact="$emit('resolve')">
      {{ chapter.title }} <PageIcon name="arrow" class="text-dim transition-[translate,color] duration-350 group-hover:translate-x-1 group-hover:text-primary" />
    </NuxtLink>
    <ul class="grid grid-cols-2 mt-2 gap-1 sm:mt-3 lg:grid-cols-4 sm:grid-cols-3">
      <li v-for="{ to, title, text } in chapter.pages" :key="to">
        <NuxtLink
          :to class="block h-full rounded-xl px-3 py-2 transition-colors duration-350 hover:bg-page"
          exact-active-class="[&>:first-child]:underline" @click.exact="$emit('resolve')"
        >
          <span class="text-[15px] text-strong font-medium decoration-2 decoration-glow underline-offset-6">{{ title }}</span>
          <span class="hidden text-[13px] text-dim leading-snug sm:block">{{ text }}</span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
