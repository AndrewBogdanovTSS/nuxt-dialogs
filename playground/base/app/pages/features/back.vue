<script setup lang="ts">
import { LazyShopFilters } from '#components'
import source from './back.vue?raw&highlight'

const presentationProps = { title: 'Filters' }
const filters = defineSurface(LazyShopFilters, { presentation: 'panel', presentationProps, closeOnBack: true })
const without = defineSurface(LazyShopFilters, { presentation: 'panel', presentationProps })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Back button" :result :sources="{ 'back.vue': source }">
    <p>
      On a phone, many people close what covers the page with the Back button or its gesture. With <code>closeOnBack</code> that closes the
      surface, and the address stays the same. Without it, the browser leaves the page.
    </p>
    <p>
      However the surface closes, nothing of it stays in the history: the next step back leads to the page before this one.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(filters.open())">
        Filters that Back closes
      </button>
      <button class="button" @click="show(without.open())">
        Filters without it
      </button>
    </div>
  </ExamplePage>
</template>
