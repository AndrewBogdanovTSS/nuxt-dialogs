<script setup lang="ts">
const pages = [
  { to: '/', title: 'Overview' },
  { to: '/one-component', title: 'One component' },
  { to: '/independent', title: 'Independent' }
]
</script>

<template>
  <div class="min-h-dvh bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[14rem_1fr]">
    <nav aria-label="Examples" class="flex flex-wrap gap-1 border-b border-slate-200 bg-white p-4 lg:flex-col lg:flex-nowrap lg:border-b-0 lg:border-r">
      <NuxtLink
        v-for="{ to, title } in pages" :key="to" :to="to"
        class="rounded-md px-3 py-2 hover:bg-slate-100" exact-active-class="bg-teal-50 font-medium text-teal-800"
      >
        {{ title }}
      </NuxtLink>
    </nav>
    <NuxtPage />
  </div>
</template>
