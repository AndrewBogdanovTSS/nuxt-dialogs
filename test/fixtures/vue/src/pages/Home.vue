<script setup lang="ts">
import { defineSurface } from 'vue-hoverboard'
import { ref } from 'vue'
import AskName from '../components/AskName.vue'

const askName = defineSurface(AskName, { presentation: { base: 'panel', lg: 'modal' } })
const answer = ref('')
const ask = async () => {
  const result = await askName.open({ question: 'Who are you?' })
  answer.value = result.status === 'resolved' ? result.value : result.reason
}
</script>

<template>
  <main>
    <h1>Home</h1>
    <button id="ask" @click="ask">Ask</button>
    <output>{{ answer }}</output>
  </main>
</template>
