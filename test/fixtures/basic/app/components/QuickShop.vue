<script lang="ts">
import { LazyConfirm } from '#components'

const quickShop = defineSurface(LazyConfirm, { presentation: false })
</script>

<script setup lang="ts">
const route = useRoute()
const log = useState<string[]>('log')
const open = computed({
  get: () => Boolean(route.query.product),
  set: (value) => {
    if (!value) void navigateTo({ query: { ...route.query, product: undefined } })
  }
})
</script>

<template>
  <main>
    <NuxtLink v-for="to in ['/shop?product=1&color=red', '/shop?product=2&color=red', '/later', '/slow']" :key="to" :to="to">
      {{ to }}
    </NuxtLink>
    <SurfaceHost
      v-model:open="open" :surface="quickShop" :props="{ message: `Product ${route.query.product}` }"
      @result="log.push($event.status === 'resolved' ? 'resolved' : $event.reason)"
    />
  </main>
</template>
