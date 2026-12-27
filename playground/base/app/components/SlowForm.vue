<script setup lang="ts">
defineEmits<{ resolve: [city: string], dismiss: [] }>()

// The data that the form needs. The surface waits for it at each opening.
const cities = await new Promise<string[]>((resolve) => {
  setTimeout(() => resolve(['Vienna', 'Graz', 'Linz']), 1500)
})
const city = ref(cities[0] ?? '')
</script>

<template>
  <form class="p-6" @submit.prevent="$emit('resolve', city)">
    <h2 class="text-xl font-semibold">
      Pick a city
    </h2>
    <label class="mt-4 block">
      City
      <select v-model="city" class="field" name="city">
        <option v-for="name in cities" :key="name">{{ name }}</option>
      </select>
    </label>
    <button class="button-main mt-6">
      Take it
    </button>
  </form>
</template>
