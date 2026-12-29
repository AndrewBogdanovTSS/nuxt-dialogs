<script setup lang="ts">
import { ref } from 'vue'
import { defineSurface, SurfaceHost } from 'vue-hoverboard'
import Confirm from './Confirm.vue'
import Pick from './Pick.vue'

const confirm = defineSurface(Confirm)
const pick = defineSurface(Pick)
const isOpen = ref(false)
const text = ref('')
const onAnswer = (_answer: boolean) => {}
const onText = (_text: string) => {}
</script>

<template>
  <SurfaceHost :surface="confirm" />
  <SurfaceHost :surface="pick">
    <p>From the page</p>
  </SurfaceHost>
  <SurfaceHost :surface="confirm" :props="{ message: 'Delete?' }" keep-mounted />
  <SurfaceHost :surface="confirm" :props="{ danger: true }" />
  <SurfaceHost :surface="confirm" :presentation-props="{ title: 'Sure?' }" />
  <!-- @vue-expect-error no window has such a prop -->
  <SurfaceHost :surface="confirm" :presentation-props="{ tilte: 'Sure?' }" />
  <!-- @vue-expect-error there is no such size -->
  <SurfaceHost :surface="confirm" :presentation-props="{ size: 'huge' }" />
  <SurfaceHost
    v-model:open="isOpen"
    :surface="confirm"
    @result="(result) => { if (result.status === 'resolved') onAnswer(result.value) }"
  />
  <!-- @vue-expect-error the model is a boolean -->
  <SurfaceHost v-model:open="text" :surface="confirm" />
  <!-- @vue-expect-error the value is a boolean -->
  <SurfaceHost :surface="confirm" @result="(result) => { if (result.status === 'resolved') onText(result.value) }" />
  <!-- @vue-expect-error the type is wrong -->
  <SurfaceHost :surface="confirm" :props="{ message: 1 }" />
  <!-- @vue-expect-error there is no such prop -->
  <SurfaceHost :surface="confirm" :props="{ title: 'Sure?' }" />
  <!-- @vue-expect-error a component is not what `defineSurface` returns -->
  <SurfaceHost :surface="Confirm" />
  <!-- @vue-expect-error it has to name a surface -->
  <SurfaceHost />
</template>
