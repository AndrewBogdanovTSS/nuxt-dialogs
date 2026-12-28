<script setup lang="ts">
import { LazyStackStep } from '#components'
import stackStep from '../../components/StackStep.vue?raw&highlight'
import source from './stack.vue?raw&highlight'

const { open, stack } = useSurfaces()
const { result, show } = useResult()
const start = () => show(open(LazyStackStep, { depth: 1 }, { presentation: 'modal', presentationProps: { title: 'Dialog 1' } }))
</script>

<template>
  <ExamplePage title="Stack" :result :sources="{ 'stack.vue': source, 'StackStep.vue': stackStep }">
    <p>
      Surfaces stand on each other. Escape and <code>closeTop()</code> close the top one, and the one below is active again. The mode
      <code>replace</code> puts a new one in the place of the top one. The result at the bottom is that of the first dialog.
    </p>
    <button class="button-main" @click="start">
      Open a dialog
    </button>
    <p>
      <code>useSurfaces().stack</code> is what is open now, from the bottom to the top:
    </p>
    <ol class="list-decimal pl-6">
      <li v-for="entry in stack" :key="entry.level">
        {{ entry.content.presentation?.props?.title }}, level {{ entry.level }}{{ entry.isTop ? ', the top one' : '' }}
      </li>
      <li v-if="stack.length === 0" class="list-none">
        Nothing
      </li>
    </ol>
  </ExamplePage>
</template>
