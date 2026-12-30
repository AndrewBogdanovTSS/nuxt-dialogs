<script setup lang="ts">
import { LazyDeliveryHelp, LazyQuickShop } from '#components'
import quickShop from '../../components/QuickShop.vue?raw&highlight'
import inQuery from '../../composables/useSurfaceInQuery.ts?raw&highlight'
import inUrl from '../../composables/useSurfaceInUrl.ts?raw&highlight'
import surfaces from '../../surfaces?raw&highlight'
import source from './url.vue?raw&highlight'

const products = [{ name: 'Linen shirt', price: 49 }, { name: 'Wool socks', price: 12 }, { name: 'Rain jacket', price: 129 }]
const shop = defineSurface(LazyQuickShop, { presentation: 'modal', presentationProps: { title: 'Quick shop' } })
const help = defineSurface(LazyDeliveryHelp, { presentation: 'panel', presentationProps: { title: 'Help' } })
const route = useRoute()
const { closeAll } = useSurfaces()
// The query is the state. Closing the surface takes the product out of it, keeps the rest, and is no step in the history.
const { isOpen, props } = useSurfaceInQuery('product', (id) => {
  const product = products[Number(id) - 1]
  return product && { product }
})
const { isOpen: isHelpOpen } = useSurfaceInQuery('help', () => ({}))

// These have no place in the page. Only what stands here opens. The voucher is for guests, and the welcome of the others is another one.
const isGuest = ref(true)
const result = useSurfaceInUrl({
  sizeGuide: () => sizeGuide,
  deliveryHelp: () => deliveryHelp,
  voucher: () => isGuest.value ? voucher : undefined,
  welcome: () => isGuest.value ? voucher : deliveryHelp
})
const links = { sizeGuide: 'Size guide', deliveryHelp: 'Delivery', voucher: 'Voucher for guests', welcome: 'Welcome', colors: 'Not in the list' }
</script>

<template>
  <ExamplePage
    title="URL" :result="isOpen ? 'waiting' : result"
    :sources="{ 'url.vue': source, 'useSurfaceInQuery.ts': inQuery, 'useSurfaceInUrl.ts': inUrl, 'app/surfaces.ts': surfaces, 'QuickShop.vue': quickShop }"
  >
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
    <SurfaceHost v-model:open="isOpen" :surface="shop" :props="props" @result="result = $event" />
    <p>
      Two surfaces can follow the query at once, each with its own name in it.
    </p>
    <p class="flex flex-wrap gap-3">
      <NuxtLink :to="{ query: { ...route.query, product: 2, help: 1 } }" class="button">
        Wool socks with help
      </NuxtLink>
      <button class="button" type="button" @click="closeAll()">
        Close all
      </button>
    </p>
    <SurfaceHost v-model:open="isHelpOpen" :surface="help" />
    <p>
      A link can also name any surface of the app, such as <code>#modal=sizeGuide</code>, and then the page has nothing for it. Anybody can
      write a link, so only the names in a list open, and a check of the app comes first. Closing the surface takes the name out of the
      address.
    </p>
    <ul class="flex flex-wrap gap-3">
      <li v-for="(title, name) in links" :key="name">
        <NuxtLink :to="{ query: route.query, hash: `#modal=${name}` }" class="button">
          {{ title }}
        </NuxtLink>
      </li>
    </ul>
    <label class="flex items-center gap-2">
      <input v-model="isGuest" type="checkbox" name="guest">
      I am a guest
    </label>
    <p>The query now: <code>{{ route.query }}</code></p>
  </ExamplePage>
</template>
