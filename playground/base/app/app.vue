<script setup lang="ts">
import './assets/theme.css'

// The site is in a folder of its domain, and only the app knows which one
const { app } = useRuntimeConfig()
const { ownPages } = useAppConfig()
const icon = `${app.baseURL}icon.svg`
/** The other sites of the domain have a key of their own. */
const THEME = 'vue-hoverboard-theme'
useHead({
  link: [{ rel: 'icon', type: 'image/svg+xml', href: icon }],
  // Before the first paint, so that a dark page is not light for a moment
  script: [{ innerHTML: `{let t;try{t=localStorage.getItem('${THEME}')}catch{}document.documentElement.classList.toggle('dark',t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches)}` }]
})

const switchTheme = () => {
  const isDark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem(THEME, isDark ? 'dark' : 'light')
  }
  catch {
    // A browser can forbid it. Then the choice lasts until the page is left.
  }
}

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
    { to: '/presentations/toast', title: 'Toast' },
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
    { to: '/features/focus', title: 'Focus' },
    ...ownPages
  ],
  Architecture: [
    { to: '/architecture/parts', title: 'Parts' },
    { to: '/architecture/wrappers', title: 'Wrappers' },
    { to: '/architecture/life', title: 'Life of a surface' }
  ]
}
const outside = {
  npm: 'https://www.npmjs.com/package/vue-hoverboard',
  GitHub: 'https://github.com/AndrewBogdanovTSS/vue-hoverboard'
}
const link = 'block whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-dim transition-colors hover:text-strong'
const active = 'bg-primary/10 font-medium text-primary!'
</script>

<template>
  <!-- `clip` and not `hidden`: a light behind the logo cannot make the page wider, and the header still sticks -->
  <div class="min-h-dvh overflow-x-clip">
    <header class="sticky top-0 z-5 border-b border-line bg-page/75 backdrop-blur-[8px]">
      <div class="mx-auto h-16 max-w-6xl flex items-center gap-4 px-4 lg:px-6">
        <NuxtLink to="/" class="inline-flex items-center gap-2.5 text-lg text-strong font-medium font-heading">
          <img :src="icon" alt="" class="size-7">
          <span>vue-<span class="text-primary">hoverboard</span></span>
        </NuxtLink>
        <div class="ml-auto flex items-center gap-4 text-sm font-medium">
          <a v-for="(href, name) in outside" :key="name" :href class="text-dim transition-colors hover:text-strong">{{ name }}</a>
          <button
            type="button" aria-label="Switch between light and dark" @click="switchTheme"
            class="size-9 grid cursor-pointer place-items-center rounded-md text-lg text-dim transition-colors hover:bg-accented hover:text-strong"
          >
            <PageIcon name="moon" class="dark:hidden" />
            <PageIcon name="sun" class="hidden dark:block" />
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto max-w-6xl px-4 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10 lg:px-6">
      <nav aria-label="Examples" class="border-b border-line py-3 lg:sticky lg:top-16 [scrollbar-width:thin] lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:border-0 lg:py-8">
        <NuxtLink to="/" class="w-fit lg:w-auto" :class="link" :exact-active-class="active">
          Overview
        </NuxtLink>
        <div v-for="(pages, group) in groups" :key="group" class="mt-2 lg:mt-6">
          <h2 class="px-3 py-1 text-sm font-medium">
            {{ group }}
          </h2>
          <!-- One line that scrolls on a narrow screen, so that the example is not far below -->
          <ul class="flex overflow-x-auto [scrollbar-width:none] lg:block">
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
    <AppToasts />
  </div>
</template>
