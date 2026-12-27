<script setup lang="ts">
import { ShopLinks, SpringOffer } from '#components'
import source from './server.vue?raw'

const button = useTemplateRef('button')
const menu = defineSurface(ShopLinks, { presentation: 'megaMenu', presentationProps: { title: 'Shop' }, anchor: button })
const offer = defineSurface(SpringOffer, { presentation: 'banner', presentationProps: { title: 'Spring sale' }, mode: 'detached' })
const isOfferOpen = ref(true)
const result = shallowRef()

/** The same page once more, as a search engine gets it. */
const html = ref('')
onMounted(async () => {
  const text = await (await fetch(location.pathname)).text()
  const page = new DOMParser().parseFromString(text, 'text/html')
  html.value = [...page.querySelectorAll('main nav, main aside')].map((element) => element.outerHTML).join('\n\n')
})
</script>

<template>
  <ExamplePage title="Server" :result="isOfferOpen ? 'waiting' : result" :sources="{ 'server.vue': source }">
    <p>
      A <code>&lt;SurfaceHost&gt;</code> stands in the page, so the server renders it too. With <code>keep-mounted</code> a closed surface is
      in the HTML and hidden. With <code>v-model:open</code> an open one is there from the first moment, before any script runs.
    </p>
    <div class="relative flex items-center border border-slate-200 rounded-md bg-white p-3">
      <button ref="button" class="button-main" :aria-expanded="menu.isOpen" @click="menu.isOpen ? menu.close() : menu.open()">
        Shop
      </button>
      <SurfaceHost :surface="menu" keep-mounted />
    </div>
    <SurfaceHost v-model:open="isOfferOpen" :surface="offer" @result="result = $event" />
    <p>This is what the server sent for the closed menu and for the open banner:</p>
    <pre class="max-h-80 overflow-auto border border-slate-200 rounded-md bg-white p-4 text-sm" data-html>{{ html }}</pre>
  </ExamplePage>
</template>
