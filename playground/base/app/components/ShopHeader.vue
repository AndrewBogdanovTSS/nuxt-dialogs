<script setup lang="ts">
/** The header of a shop: a row of entries, and on a narrow screen one button for all of them. */
import { LazyShopMenu } from '#components'
import type { SurfaceResult } from 'vue-hoverboard'
import type { Category } from '../categories'

defineProps<{ categories: Category[] }>()
defineEmits<{ result: [result: SurfaceResult] }>()
/** The entry whose menu is open. There is one name, so there is one menu. */
const current = ref<string>()
const setOpen = (title: string, isOpen: boolean) => {
  if (isOpen) current.value = title
  // Another one can be open already
  else if (current.value === title) current.value = undefined
}
// A modal holds the focus and a menu does not, so these are two surfaces
const all = defineSurface(LazyShopMenu, { presentation: 'panel', presentationProps: { title: 'Menu', position: 'left' } })
</script>

<template>
  <header class="relative flex items-center rounded-t-md px-3 transition-colors" :class="current ? 'bg-page text-strong' : 'text-white'">
    <strong class="px-3 py-4 text-inherit">Shop</strong>
    <nav aria-label="Shop" class="hidden lg:block">
      <ul class="flex">
        <ShopHeaderEntry
          v-for="category in categories" :key="category.title" :category :open="current === category.title"
          @update:open="setOpen(category.title, $event)" @result="$emit('result', $event)"
        />
      </ul>
    </nav>
    <button type="button" class="ml-auto cursor-pointer p-3 lg:hidden" aria-haspopup="dialog" @click="all.open({ categories })">
      Menu
    </button>
    <SurfaceHost :surface="all" @result="$emit('result', $event)" />
  </header>
</template>
