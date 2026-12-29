<script setup lang="ts">
import { LazyOrderReview, LazyVoucherForm } from '#components'
import orderButton from '../../components/OrderButton.vue?raw&highlight'
import orderReview from '../../components/OrderReview.vue?raw&highlight'
import orderTotal from '../../components/OrderTotal.vue?raw&highlight'
import voucherForm from '../../components/VoucherForm.vue?raw&highlight'
import source from './context.vue?raw&highlight'

const review = defineSurface(LazyOrderReview, { presentation: 'modal', presentationProps: { title: 'Your order' } })
const voucher = defineSurface(LazyVoucherForm, { presentation: 'modal', presentationProps: { title: 'Your voucher' } })
const used = ref('')
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="Context" :result
    :sources="{ 'context.vue': source, 'OrderReview.vue': orderReview, 'OrderTotal.vue': orderTotal, 'OrderButton.vue': orderButton, 'VoucherForm.vue': voucherForm }"
  >
    <p>
      The button that answers is two components deep. With <code>useSurfaceContext()</code> it answers itself, and the ones in between
      pass no events. A presentation gets its element, its focus and its place from there too.
    </p>
    <button class="button-main" @click="show(review.open())">
      Review the order
    </button>
    <p>
      The form below stands in this page, and the button opens the same one in a modal. It asks with <code>optional: true</code>, so in
      the page it gets nothing, and has no button to close it.
    </p>
    <VoucherForm class="max-w-80" @resolve="used = $event" />
    <p v-if="used" role="status">
      The page has used {{ used }}.
    </p>
    <button class="button" @click="show(voucher.open())">
      The same form in a modal
    </button>
  </ExamplePage>
</template>
