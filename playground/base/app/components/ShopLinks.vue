<script setup lang="ts">
const groups = {
  'Over the page': { Adaptive: 'adaptive', Modal: 'modal', Alert: 'alert', Panel: 'panel' },
  'Beside the page': { 'Side panel': 'side-panel', Banner: 'banner' }
}
</script>

<template>
  <div class="grid gap-4 p-5 sm:grid-cols-2">
    <div v-for="(links, group) in groups" :key="group">
      <h2 class="text-sm text-slate-500">
        {{ group }}
      </h2>
      <ul class="mt-1">
        <li v-for="(name, title) in links" :key="name">
          <NuxtLink :to="`/presentations/${name}`" class="block py-1 text-teal-800 underline">
            {{ title }}
          </NuxtLink>
        </li>
      </ul>
    </div>
  </div>
</template>
