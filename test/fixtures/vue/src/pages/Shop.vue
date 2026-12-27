<script setup lang="ts">
import { SurfaceHost } from 'vue-hoverboard'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { quickShop } from '../surfaces'

const route = useRoute()
const router = useRouter()
const open = computed({
  get: () => Boolean(route.query.product),
  set: () => void router.push({ query: { ...route.query, product: undefined } })
})
</script>

<template>
  <main>
    <h1>Shop</h1>
    <SurfaceHost v-model:open="open" :surface="quickShop" :props="{ question: `Product ${route.query.product}` }" />
  </main>
</template>
