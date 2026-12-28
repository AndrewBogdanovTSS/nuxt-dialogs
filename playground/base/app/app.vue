<script setup lang="ts">
// The site is in a folder of its domain, and only the app knows which one
const { app } = useRuntimeConfig()
useHead({ link: [{ rel: 'icon', type: 'image/svg+xml', href: `${app.baseURL}icon.svg` }] })

const groups = {
  'Two strategies': [
    { to: '/one-component', title: 'One component' },
    { to: '/independent', title: 'Independent' }
  ],
  Presentations: [
    { to: '/presentations/adaptive', title: 'Adaptive' },
    { to: '/presentations/modal', title: 'Modal' },
    { to: '/presentations/alert', title: 'Alert' },
    { to: '/presentations/panel', title: 'Panel' },
    { to: '/presentations/side-panel', title: 'Side panel' },
    { to: '/presentations/banner', title: 'Banner' },
    { to: '/presentations/popover', title: 'Popover dialog' },
    { to: '/presentations/mega-menu', title: 'Mega menu' },
    { to: '/presentations/tooltip', title: 'Tooltip' },
    { to: '/presentations/none', title: 'None' },
    { to: '/presentations/modal-in-html', title: 'In the first HTML' }
  ],
  Features: [
    { to: '/features/result', title: 'Result' },
    { to: '/features/stack', title: 'Stack' },
    { to: '/features/host', title: 'Host' },
    { to: '/features/context', title: 'Context' },
    { to: '/features/loading', title: 'Loading' },
    { to: '/features/error', title: 'Error' },
    { to: '/features/navigation', title: 'Navigation' },
    { to: '/features/back', title: 'Back button' },
    { to: '/features/url', title: 'URL' },
    { to: '/features/server', title: 'Server' },
    { to: '/features/layers', title: 'Layers' },
    { to: '/features/names', title: 'Names' },
    { to: '/features/hooks', title: 'Hooks' },
    { to: '/features/focus', title: 'Focus' }
  ]
}
const link = 'block rounded-md px-3 py-1.5 hover:bg-slate-100'
const active = 'bg-teal-50 font-medium text-teal-800'
</script>

<template>
  <div class="min-h-dvh bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[14rem_1fr]">
    <nav aria-label="Examples" class="border-b border-slate-200 bg-white p-4 lg:border-b-0 lg:border-r">
      <NuxtLink to="/" :class="link" :exact-active-class="active">
        Overview
      </NuxtLink>
      <div v-for="(pages, group) in groups" :key="group" class="mt-3">
        <h2 class="px-3 text-sm text-slate-500">
          {{ group }}
        </h2>
        <ul class="flex flex-wrap lg:block">
          <li v-for="{ to, title } in pages" :key="to">
            <NuxtLink :to :class="link" :exact-active-class="active">
              {{ title }}
            </NuxtLink>
          </li>
        </ul>
      </div>
    </nav>
    <NuxtPage />
  </div>
</template>
