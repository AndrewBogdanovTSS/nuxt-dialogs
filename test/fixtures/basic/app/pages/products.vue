<script lang="ts">
import { LazyConfirm } from '#components'

const hint = defineDialog(LazyConfirm, { presentation: false })
const product = defineDialog(LazyConfirm, { presentation: false, closeOnNavigation: false })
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
    <DialogHost v-model:open="isHint" :dialog="hint" :props="{ message: 'Hint' }" />
    <NuxtLink to="/products/1">
      /products/1
    </NuxtLink>
    <DialogHost v-model:open="open" :dialog="product" :props="{ message: `Product ${route.params.id}` }" />
    <NuxtPage />
  </main>
</template>
