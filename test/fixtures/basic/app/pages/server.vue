<script lang="ts">
import { LazyConfirm, LazyMegaMenu } from '#components'

const menu = defineDialog(LazyMegaMenu)
const banner = defineDialog(LazyConfirm, { presentation: 'modal' })
const byWidth = defineDialog(LazyConfirm, { presentation: { base: 'panel', lg: 'modal' } })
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
    <DialogHost :dialog="menu" :props="{ items: ['/shoes', '/shirts'] }" keep-mounted />
    <DialogHost v-model:open="isOpen" :dialog="banner" :props="{ message: `Sale ${query.banner}` }" />
    <DialogHost v-if="query.width" :dialog="byWidth" :props="{ message: 'Wide' }" open />
    <OpenDialogs />
  </main>
</template>
