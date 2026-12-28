<script setup lang="ts">
import { LazyOrderReview } from '#components'
import orderButton from '../../components/OrderButton.vue?raw&highlight'
import orderReview from '../../components/OrderReview.vue?raw&highlight'
import orderTotal from '../../components/OrderTotal.vue?raw&highlight'
import source from './context.vue?raw&highlight'

const review = defineSurface(LazyOrderReview, { presentation: 'modal', presentationProps: { title: 'Your order' } })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Context" :result
    :sources="{ 'context.vue': source, 'OrderReview.vue': orderReview, 'OrderTotal.vue': orderTotal, 'OrderButton.vue': orderButton }"
  >
    <p>
      The button that answers is two components deep. With <code>useSurfaceContext()</code> it answers itself, and the ones in between
      pass no events. A presentation gets its element, its focus and its place from there too.
    </p>
    <button class="button-main" @click="show(review.open())">
      Review the order
    </button>
  </ExamplePage>
</template>
