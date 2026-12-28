<script setup lang="ts">
import { LazySizeGuide } from '#components'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
import sizeGuide from '../../components/SizeGuide.vue?raw&highlight'
import source from './none.vue?raw&highlight'

const guide = defineSurface(LazySizeGuide, { presentation: false })
const { element } = useAppConfig()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="None" :result
    :facts="{
      Element: element,
      Role: 'dialog',
      Focus: 'Goes to the first control, stays inside, and returns to the button',
      Keys: 'Tab and Shift+Tab move inside, Escape dismisses'
    }"
    :sources="{ 'none.vue': source, 'SizeGuide.vue': sizeGuide, 'BaseDialog.vue': baseDialog }"
  >
    <p>
      A surface that brings its own window. With <code>presentation: false</code> nothing stands around it, also not the adaptive one,
      so the component does all of the work itself: the element, the role, the focus and the keys.
    </p>
    <button class="button-main" @click="show(guide.open())">
      Which size do I need?
    </button>
  </ExamplePage>
</template>
