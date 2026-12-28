<script setup lang="ts">
import { ShopLinks } from '#components'
import appMegaMenu from '../../components/AppMegaMenu.vue?raw&highlight'
import shopLinks from '../../components/ShopLinks.vue?raw&highlight'
import atElement from '../../composables/useAtElement.ts?raw&highlight'
import source from './mega-menu.vue?raw&highlight'

const id = useId()
const button = useTemplateRef('button')
// Not lazy: its links are in the HTML of the page
const menu = defineSurface(ShopLinks, { presentation: 'megaMenu', presentationProps: { title: 'Shop', id }, anchor: button })
const { result, show } = useResult()
const toggle = () => menu.isOpen ? menu.close() : show(menu.open())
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
    :sources="{ 'mega-menu.vue': source, 'AppMegaMenu.vue': appMegaMenu, 'useAtElement.ts': atElement, 'ShopLinks.vue': shopLinks }"
  >
    <p>
      The navigation of a shop. It is kept in the page while it is closed, so its links are in the HTML that a search engine reads.
      A link to another page closes it.
    </p>
    <div class="relative flex items-center border border-line rounded-md bg-muted p-3">
      <button ref="button" class="button-main" :aria-expanded="menu.isOpen" :aria-controls="id" @click="toggle">
        Shop
      </button>
      <SurfaceHost :surface="menu" keep-mounted />
    </div>
  </ExamplePage>
</template>
