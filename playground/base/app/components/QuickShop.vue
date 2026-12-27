<script setup lang="ts">
const { product } = defineProps<{ product: { name: string, price: number } }>()
defineEmits<{ resolve: [item: { name: string, size: string }], dismiss: [] }>()
const size = ref('M')
</script>

<template>
  <form class="p-5" @submit.prevent="$emit('resolve', { name: product.name, size })">
    <h2 class="text-xl font-semibold">
      {{ product.name }}
    </h2>
    <div class="mt-3 flex items-end gap-2">
      <label class="grow">
        Size
        <select v-model="size" class="field" name="size">
          <option v-for="name in ['S', 'M', 'L', 'XL']" :key="name">{{ name }}</option>
        </select>
      </label>
      <InfoTip label="How does it fit?" text="It is wide, so take one size less." />
    </div>
    <button class="button-main mt-4">
      Add for €{{ product.price }}
    </button>
  </form>
</template>
