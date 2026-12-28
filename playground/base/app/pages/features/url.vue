<script setup lang="ts">
import { LazyQuickShop } from '#components'
import quickShop from '../../components/QuickShop.vue?raw&highlight'
import source from './url.vue?raw&highlight'

const products = [{ name: 'Linen shirt', price: 49 }, { name: 'Wool socks', price: 12 }, { name: 'Rain jacket', price: 129 }]
const shop = defineSurface(LazyQuickShop, { presentation: 'modal', presentationProps: { title: 'Quick shop' } })
const route = useRoute()
const router = useRouter()
const product = computed(() => products[Number(route.query.product) - 1])
// The query is the state. Closing the surface takes the product out of it, keeps the rest, and is no step in the history.
const isOpen = computed({
  get: () => product.value !== undefined,
  set: () => void router.replace({ query: { ...route.query, product: undefined } })
})
const result = shallowRef()
</script>

<template>
  <ExamplePage title="URL" :result="isOpen ? 'waiting' : result" :sources="{ 'url.vue': source, 'QuickShop.vue': quickShop }">
    <p>
      A product has an address, so a visitor can share it, reload it, and leave it with the back button. The page is made before anybody
      visits it, so the server does not know the query. The surface opens as soon as the page has mounted.
    </p>
    <ul class="flex flex-wrap gap-3">
      <li v-for="({ name }, index) in products" :key="name">
        <NuxtLink :to="{ query: { ...route.query, product: index + 1 } }" class="button">
          {{ name }}
        </NuxtLink>
      </li>
    </ul>
    <p>The query now: <code>{{ route.query }}</code></p>
    <SurfaceHost v-model:open="isOpen" :surface="shop" :props="product && { product }" @result="result = $event" />
  </ExamplePage>
</template>
