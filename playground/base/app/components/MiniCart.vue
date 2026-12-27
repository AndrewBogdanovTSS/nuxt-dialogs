<script setup lang="ts">
defineProps<{ items: { name: string, price: number }[] }>()
defineEmits<{ resolve: ['checkout'], dismiss: [] }>()
</script>

<template>
  <div class="p-5">
    <h2 class="text-xl font-semibold">
      Your cart
    </h2>
    <ul class="mt-3 divide-y divide-slate-200">
      <li v-for="{ name, price } in items" :key="name" class="flex justify-between py-2">
        <span>{{ name }}</span>
        <span>€{{ price }}</span>
      </li>
    </ul>
    <div class="mt-4 flex gap-3">
      <button class="button-main" type="button" @click="$emit('resolve', 'checkout')">
        Check out
      </button>
      <button class="button" type="button" @click="$emit('dismiss')">
        Close
      </button>
    </div>
  </div>
</template>
