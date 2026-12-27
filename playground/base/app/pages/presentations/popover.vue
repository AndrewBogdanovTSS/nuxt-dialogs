<script setup lang="ts">
import { LazyMiniCart, LazyQuickShop } from '#components'
import appPopover from '~/components/AppPopover.vue?raw'
import miniCart from '../../components/MiniCart.vue?raw'
import quickShop from '../../components/QuickShop.vue?raw'
import atElement from '../../composables/useAtElement.ts?raw'
import source from './popover.vue?raw'
import { breakpoints } from '../../../breakpoints'

const products = [{ name: 'Linen shirt', price: 49 }, { name: 'Wool socks', price: 12 }, { name: 'Rain jacket', price: 129 }]
const cartButton = useTemplateRef('cartButton')
// A modal panel holds the focus and a popover does not, so these are two components
const cart = defineSurface(LazyMiniCart, {
  presentation: { base: 'panel', lg: 'popover' },
  presentationProps: { title: 'Your cart' },
  anchor: cartButton
})
const shop = defineSurface(LazyQuickShop, { presentation: 'popover', presentationProps: { title: 'Quick shop' } })
const { element, popover } = useAppConfig()
const { result, show } = useResult()

// The click on the button is not a click outside, so the button closes the cart too
const toggleCart = () => cart.isOpen ? cart.close() : show(cart.open({ items: products.slice(0, 2) }))
</script>

<template>
  <ExamplePage
    title="Popover dialog" :result
    :facts="{
      Element: `${popover}, and on a narrow screen ${element}`,
      Role: 'dialog',
      Focus: 'Goes to the first control, can leave, and returns to the button',
      Keys: 'Escape dismisses it'
    }"
    :sources="{ 'popover.vue': source, 'AppPopover.vue': appPopover, 'useAtElement.ts': atElement, 'MiniCart.vue': miniCart, 'QuickShop.vue': quickShop }"
  >
    <p>
      A dialog at an element. The page stays usable, and a click outside dismisses it.
    </p>
    <div class="flex items-center justify-between border border-slate-200 rounded-md bg-white p-3">
      <span class="font-medium">Shop</span>
      <button ref="cartButton" class="button-main" :aria-expanded="cart.isOpen" @click="toggleCart">
        Cart (2)
      </button>
    </div>
    <p>
      The cart knows its button from the start. Below {{ breakpoints.lg }} pixels it is a modal panel, because there is no room beside a button.
      Each product below opens the same quick shop, at the button that was clicked.
    </p>
    <ul class="grid gap-3 sm:grid-cols-3">
      <li v-for="product in products" :key="product.name" class="border border-slate-200 rounded-md bg-white p-3">
        <p>{{ product.name }}</p>
        <button class="button mt-2" @click="show(shop.open({ product }, { anchor: $event.currentTarget }))">
          Quick shop
        </button>
      </li>
    </ul>
  </ExamplePage>
</template>
