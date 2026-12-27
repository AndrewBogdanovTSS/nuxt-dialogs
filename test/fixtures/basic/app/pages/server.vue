<script lang="ts">
import { LazyConfirm, LazyMegaMenu } from '#components'

const menu = defineSurface(LazyMegaMenu)
const banner = defineSurface(LazyConfirm, { presentation: 'modal' })
const byWidth = defineSurface(LazyConfirm, { presentation: { base: 'panel', lg: 'modal' } })
</script>

<script setup lang="ts">
const { query } = useRoute()
const isOpen = ref(Boolean(query.banner))
const reason = useState('reason', () => '')
if (import.meta.server) {
  const result = await banner.open({ message: 'From the setup' })
  reason.value = result.status === 'dismissed' ? result.reason : ''
}
</script>

<template>
  <main>
    <button id="menu" @click="menu.open({ items: ['/shoes', '/shirts'] })">
      Menu
    </button>
    <output>{{ reason }}</output>
    <SurfaceHost :surface="menu" :props="{ items: ['/shoes', '/shirts'] }" keep-mounted />
    <SurfaceHost v-model:open="isOpen" :surface="banner" :props="{ message: `Sale ${query.banner}` }" />
    <SurfaceHost v-if="query.width" :surface="byWidth" :props="{ message: 'Wide' }" open />
    <OpenSurfaces />
  </main>
</template>
