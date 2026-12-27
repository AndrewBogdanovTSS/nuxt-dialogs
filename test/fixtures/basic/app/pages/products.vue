<script lang="ts">
import { LazyConfirm } from '#components'

const hint = defineSurface(LazyConfirm, { presentation: false })
const product = defineSurface(LazyConfirm, { presentation: false, closeOnNavigation: false })
</script>

<script setup lang="ts">
const route = useRoute()
const isHint = ref(false)
const open = computed({
  get: () => Boolean(route.params.id),
  set: (value) => {
    if (!value) void navigateTo('/products')
  }
})
</script>

<template>
  <main>
    <input>
    <button id="hint" @click="isHint = true">
      Hint
    </button>
    <output>{{ isHint }}</output>
    <SurfaceHost v-model:open="isHint" :surface="hint" :props="{ message: 'Hint' }" />
    <NuxtLink to="/products/1">
      /products/1
    </NuxtLink>
    <SurfaceHost v-model:open="open" :surface="product" :props="{ message: `Product ${route.params.id}` }" />
    <NuxtPage />
  </main>
</template>
