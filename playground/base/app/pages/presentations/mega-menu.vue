<script setup lang="ts">
import appMegaMenu from '../../components/AppMegaMenu.vue?raw&highlight'
import categoryLinks from '../../components/CategoryLinks.vue?raw&highlight'
import categoryMenu from '../../components/CategoryMenu.vue?raw&highlight'
import shopHeader from '../../components/ShopHeader.vue?raw&highlight'
import shopHeaderEntry from '../../components/ShopHeaderEntry.vue?raw&highlight'
import shopMenu from '../../components/ShopMenu.vue?raw&highlight'
import atElement from '../../composables/useAtElement.ts?raw&highlight'
import source from './mega-menu.vue?raw&highlight'
import type { SurfaceResult } from 'vue-hoverboard'
import { breakpoints } from '../../../breakpoints'
import { categories } from '../../categories'

const route = useRoute()
const result = shallowRef<SurfaceResult>()
</script>

<template>
  <ExamplePage
    title="Mega menu" :result
    :facts="{
      Element: '<nav> with a label. Its button has aria-expanded',
      Role: 'navigation, and not menu: that one is for the commands of an app',
      Focus: 'Stays on the button. The links come next with Tab',
      Keys: 'Escape dismisses it'
    }"
    :sources="{
      'mega-menu.vue': source, 'ShopHeader.vue': shopHeader, 'ShopHeaderEntry.vue': shopHeaderEntry, 'AppMegaMenu.vue': appMegaMenu,
      'CategoryMenu.vue': categoryMenu, 'CategoryLinks.vue': categoryLinks, 'ShopMenu.vue': shopMenu, 'useAtElement.ts': atElement
    }"
  >
    <p>
      The navigation of a shop. Each entry is a link to its category. The mouse opens its menu, and so does the button next to it, for the
      keyboard and for a finger. Below {{ breakpoints.lg }} pixels the same links are in a modal panel.
    </p>
    <div class="min-h-60 rounded-md from-emerald-700 to-sky-900 bg-gradient-to-br">
      <ShopHeader :categories @result="result = $event" />
      <p class="p-6 text-2xl text-white font-heading">
        {{ route.query.category ?? 'everybody' }}{{ route.query.kind ? `, ${route.query.kind}` : '' }}
      </p>
    </div>
    <p>
      The closed menus are kept in the page, so their links are in the HTML that a search engine reads. The code of the links waits until
      somebody touches them.
    </p>
  </ExamplePage>
</template>
