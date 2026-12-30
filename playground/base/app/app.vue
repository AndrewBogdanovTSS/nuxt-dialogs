<script setup lang="ts">
import './assets/theme.css'

// The site is in a folder of its domain, and only the app knows which one
const { app } = useRuntimeConfig()
const { chapters, reading, placeOf } = useChapters()
const route = useRoute()
/** The first page has the chapters themselves, so it needs no list of them beside it. */
const isFirst = computed(() => route.path === '/')
const current = computed(() => isFirst.value ? reading.value : placeOf(route.path)?.chapter.id)
const icon = `${app.baseURL}icon.svg`
/** The other sites of the domain have a key of their own. */
const THEME = 'vue-hoverboard-theme'
useHead({
  link: [{ rel: 'icon', type: 'image/svg+xml', href: icon }],
  // Before the first paint, so that a dark page is not light for a moment
  script: [{ innerHTML: `{let t;try{t=localStorage.getItem('${THEME}')}catch{}document.documentElement.classList.toggle('dark',t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches)}` }]
})

/** The new theme spreads from the button, in a browser that can do that. */
const switchTheme = ({ currentTarget }: MouseEvent) => {
  const root = document.documentElement
  const apply = () => {
    const isDark = root.classList.toggle('dark')
    try {
      localStorage.setItem(THEME, isDark ? 'dark' : 'light')
    }
    catch {
      // A browser can forbid it. Then the choice lasts until the page is left.
    }
  }
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (isStill || !('startViewTransition' in document) || !(currentTarget instanceof Element)) return apply()
  const { left, top, width, height } = currentTarget.getBoundingClientRect()
  const [x, y] = [left + width / 2, top + height / 2]
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document.startViewTransition(apply).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 550, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
  ), () => {
    // A second click ends the first one early. The theme is the right one anyway.
  })
}

const places = [{ id: 'overview', name: 'Overview', to: '/' }, ...chapters.map(({ id, name }) => ({ id, name, to: `/#${id}` }))]
const outside = {
  npm: 'https://www.npmjs.com/package/vue-hoverboard',
  GitHub: 'https://github.com/AndrewBogdanovTSS/vue-hoverboard'
}
const link = 'block whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-dim transition-colors duration-350 hover:text-strong'
const active = 'bg-muted text-strong! shadow-[inset_0_0_0_1px_var(--line)]'
</script>

<template>
  <!-- `clip` and not `hidden`: a light behind the logo cannot make the page wider, and the header still sticks -->
  <div class="min-h-dvh flex flex-col overflow-x-clip">
    <header class="page-header sticky top-0 z-5 border-b border-line/75 bg-page/60 backdrop-blur-[16px] backdrop-saturate-150">
      <div class="h-13 flex items-center gap-3 column">
        <NuxtLink to="/" aria-label="vue-hoverboard" class="inline-flex shrink-0 items-center gap-2.5 text-strong font-semibold">
          <span class="pulse"><img :src="icon" alt="" class="size-7 rounded-md"></span>
          <span class="hidden sm:inline">vue-<span class="text-primary">hoverboard</span></span>
        </NuxtLink>
        <nav aria-label="Chapters" class="ml-auto flex gap-0.5 overflow-x-auto [scrollbar-width:none]">
          <!-- For the router all of these are the same page, so it cannot say which one is current -->
          <NuxtLink
            v-for="{ id, name, to } in places" :key="id" :to :class="[link, current === id && active]"
            :aria-current="current === id ? 'true' : undefined"
          >
            {{ name }}
          </NuxtLink>
        </nav>
        <button
          type="button" aria-label="Switch between light and dark" @click="switchTheme"
          class="size-8 grid shrink-0 cursor-pointer place-items-center rounded-full text-lg text-dim transition-colors duration-350 hover:bg-muted hover:text-strong"
        >
          <PageIcon name="moon" class="turn dark:hidden" />
          <PageIcon name="sun" class="turn hidden dark:block" />
        </button>
      </div>
    </header>

    <div class="grow" :class="{ 'column lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10': !isFirst }">
      <nav v-if="!isFirst" aria-label="Examples" class="border-b border-line py-3 lg:sticky lg:top-13 [scrollbar-width:thin] lg:h-[calc(100dvh-3.25rem)] lg:overflow-y-auto lg:border-0 lg:py-8">
        <div v-for="{ id, name, pages } in chapters" :key="id" class="mt-2 first:mt-0 lg:mt-6">
          <h2 class="px-3 py-1 kicker text-[12px]!">
            {{ name }}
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

    <footer class="mt-16 border-t border-line py-8 text-sm text-dim">
      <div class="flex flex-wrap gap-x-6 gap-y-2 column">
        <span class="mr-auto">Every surface above your page, for Vue and Nuxt.</span>
        <a v-for="(href, name) in outside" :key="name" :href class="transition-colors hover:text-strong">{{ name }}</a>
      </div>
    </footer>
    <AppToasts />
  </div>
</template>

<style scoped>
/*
 * How far the reader is. It follows the scrollbar, so it never ends. The tests of the playground wait for the end of every
 * animation in a page with a surface, but not for one on a pseudo-element, so it is on one.
 */
@supports (animation-timeline: scroll()) {
  .page-header::after {
    content: ''; position: absolute; inset: auto 0 -1px; height: 2px; background: var(--glow);
    transform: scaleX(0); transform-origin: left; animation: progress linear both; animation-timeline: scroll(root);
  }
}
/* The light around the icon is an element of its own: the icon has blurs, and Firefox would draw them again for each frame */
.pulse { position: relative; }
.pulse::before { content: ''; position: absolute; inset: -4px; border-radius: 10px; background: var(--glow); opacity: 0.2; }
.pulse img { position: relative; }
@media (prefers-reduced-motion: no-preference) {
  .pulse::before { animation: pulse 2.8s ease-in-out infinite; }
  .turn { animation: turn 500ms var(--ease) backwards; }
}
@keyframes progress { to { transform: none; } }
@keyframes pulse { 50% { opacity: 0.07; scale: 1.18; } }
@keyframes turn { from { transform: rotate(-90deg) scale(0.4); opacity: 0; } }
</style>
