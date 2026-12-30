<script setup lang="ts">
import { LazyShopName, SlotContent } from '#components'
import slotContent from '../../components/SlotContent.vue?raw&highlight'
import shopName from '../../components/ShopName.vue?raw&highlight'
import source from './host.vue?raw&highlight'

const clothes = [
  { name: 'Linen shirt', sizes: ['S', 'M', 'L'] },
  { name: 'Wool socks', sizes: ['M', 'L'] },
  { name: 'Rain jacket', sizes: ['L', 'XL'] },
  { name: 'Cotton dress', sizes: ['S', 'M'] }
]
const chosen = ref<string[]>([])
const shown = computed(() => clothes.filter(({ sizes }) => chosen.value.length === 0 || sizes.some((size) => chosen.value.includes(size))))
const filters = defineSurface(SlotContent, {
  presentation: 'panel',
  presentationProps: { title: 'Filters', position: { base: 'bottom', lg: 'right' }, size: { base: 'sm', lg: 'md' } }
})
const here = defineSurface(LazyShopName, { presentation: 'modal', presentationProps: { title: 'Who provides?' } })
const elsewhere = defineSurface(LazyShopName, { presentation: 'modal', presentationProps: { title: 'Who provides?' } })
provide('shop', 'this page')
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Host" :result :sources="{ 'host.vue': source, 'SlotContent.vue': slotContent, 'ShopName.vue': shopName }">
    <p>
      A surface needs no place in a template: the package renders it at the end of the app. A <code>&lt;SurfaceHost&gt;</code> gives it a
      place in the page, and then it can have a slot and see what the page provides.
    </p>
    <p>
      The filters of this list stand in the slot as a whole, so they share the state of the page. There is nothing to send and no answer to
      wait for: the list changes with each click.
    </p>
    <button class="button-main" @click="show(filters.open())">
      Filter the clothes
    </button>
    <ul class="grid gap-3 sm:grid-cols-2">
      <li v-for="{ name, sizes } in shown" :key="name" class="flex justify-between border border-line rounded-md bg-muted p-3">
        <strong>{{ name }}</strong> {{ sizes.join(', ') }}
      </li>
    </ul>
    <p>
      The window around them has props too, such as <code>title</code>. Three places can give one, and the last one
      wins: <code>defineSurface()</code>, the host with <code>:presentation-props</code>, and <code>open()</code>. The host gives your
      choice, so the title changes with it.
    </p>
    <button class="button" @click="show(filters.open({}, { presentationProps: { title: 'What fits you?' } }))">
      With a title from open()
    </button>
    <div class="flex flex-wrap gap-3">
      <button class="button" @click="show(here.open())">
        With a host here
      </button>
      <button class="button" @click="show(elsewhere.open())">
        Without one
      </button>
    </div>
    <SurfaceHost :surface="filters" :presentation-props="chosen.length > 0 ? { title: `Filters: ${chosen.join(', ')}` } : undefined">
      <form class="min-h-full flex flex-col" @submit.prevent="filters.close()">
        <fieldset class="mx-6 my-5 grow space-y-2">
          <legend class="font-medium">
            Size
          </legend>
          <label v-for="size in ['S', 'M', 'L', 'XL']" :key="size" class="flex items-center gap-2">
            <input v-model="chosen" type="checkbox" name="size" :value="size">
            {{ size }}
          </label>
        </fieldset>
        <footer class="flex justify-end gap-3 px-6 py-4">
          <button class="button" type="button" @click="chosen = []">
            Reset
          </button>
          <button class="button-main">
            Show {{ shown.length }}
          </button>
        </footer>
      </form>
    </SurfaceHost>
    <SurfaceHost :surface="here" />
  </ExamplePage>
</template>
