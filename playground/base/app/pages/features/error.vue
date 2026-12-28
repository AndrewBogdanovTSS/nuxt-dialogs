<script setup lang="ts">
import { LazyBrokenForm } from '#components'
import brokenForm from '../../components/BrokenForm.vue?raw&highlight'
import source from './error.vue?raw&highlight'

const broken = defineSurface(LazyBrokenForm, { presentation: 'modal', presentationProps: { title: 'A broken button' } })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Error" :result :sources="{ 'error.vue': source, 'BrokenForm.vue': brokenForm }">
    <p>
      A component that throws before anybody has seen it closes its surface with the reason <code>error</code>, so nobody waits for an answer
      that cannot come. A later error, such as one in a click, goes to the app like any other. The surface stays open and keeps what was typed.
      Both are in the console.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(broken.open({ when: 'setup' }))">
        Fail before it shows
      </button>
      <button class="button" @click="show(broken.open({ when: 'click' }))">
        Fail after a click
      </button>
    </div>
  </ExamplePage>
</template>
