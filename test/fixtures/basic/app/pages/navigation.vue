<script lang="ts">
import { LazyConfirm } from '#components'

const closes = defineSurface(LazyConfirm, { presentation: false })
const stays = defineSurface(LazyConfirm, { presentation: false, closeOnNavigation: false })
</script>

<script setup lang="ts">
const log = useState<string[]>('log')

const show = async (surface: typeof closes, message: string) => {
  const result = await surface.open({ message })
  log.value.push(`${message}: ${result.status === 'resolved' ? 'resolved' : result.reason}`)
}
</script>

<template>
  <main>
    <button id="closes" @click="show(closes, 'closes')">
      Closes
    </button>
    <button id="late" @click="show(closes, 'late')">
      Closes too
    </button>
    <button id="stays" @click="show(stays, 'stays')">
      Stays
    </button>
    <button id="break" @click="showError('Broken')">
      Break
    </button>
    <NuxtLink v-for="to in ['?step=1', '#end', '/arrival', '/refused', '/moved', '/slow']" :key="to" :to="to">
      {{ to }}
    </NuxtLink>
  </main>
</template>
