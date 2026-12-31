<script setup lang="ts">
import './assets/theme.css'

// The site is in a folder of its domain, and only the app knows which one
const { app } = useRuntimeConfig()
const { chapters, reading, chapterOf } = useChapters()
const route = useRoute()
/** The first page has the chapters themselves, so it needs no list of them beside it. */
const isFirst = computed(() => route.path === '/')
const current = computed(() => isFirst.value ? reading.value : chapterOf(route.path)?.id)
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
  const timing = { duration: 550, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
  // Without the fade that the browser has for both, and that a change of the page keeps
  const solid = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] }
  document.startViewTransition(apply).ready.then(() => {
    root.animate(solid, { ...timing, pseudoElement: '::view-transition-old(root)' })
    root.animate(
      { ...solid, clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { ...timing, pseudoElement: '::view-transition-new(root)' }
    )
  }, () => {
    // A second click ends the first one early. The theme is the right one anyway.
  })
}

/** Only what is below the header needs its blur, which costs a computer without a graphics card a lot in every frame. */
const isOver = ref(false)
onMounted(() => {
  const look = () => {
    isOver.value = scrollY > 0
  }
  look()
  addEventListener('scroll', look, { passive: true })
  onBeforeUnmount(() => removeEventListener('scroll', look))
})

/** The chapter whose menu is open. There is one name, so there is one menu. */
const menu = ref<string>()
const setMenu = (id: string, isOpen: boolean) => {
  if (isOpen) menu.value = id
  // Another one can be open already
  else if (menu.value === id) menu.value = undefined
}

const outside = {
  npm: 'https://www.npmjs.com/package/vue-hoverboard',
  GitHub: 'https://github.com/AndrewBogdanovTSS/vue-hoverboard'
}
</script>

<template>
  <!-- `clip` and not `hidden`: a light behind the logo cannot make the page wider, and the header still sticks -->
  <div class="min-h-dvh flex flex-col overflow-x-clip">
    <!-- The logo of the first page is below it from the start -->
    <header class="page-header sticky top-0 z-5 border-b border-line/75 bg-page/60" :class="{ 'backdrop-blur-[16px] backdrop-saturate-150': isFirst || isOver }">
      <div class="h-13 flex items-center gap-3 column">
        <NuxtLink to="/" aria-label="vue-hoverboard" class="inline-flex shrink-0 items-center gap-2.5 text-strong font-semibold">
          <img :src="icon" alt="" class="size-7 rounded-md">
          <span class="hidden sm:inline">vue-<span class="text-primary">hoverboard</span></span>
        </NuxtLink>
        <nav aria-label="Chapters" class="ml-auto overflow-x-auto [scrollbar-width:none]">
          <ul class="flex items-center gap-0.5">
            <!-- On a phone the logo is enough -->
            <li class="hidden sm:block">
              <NuxtLink to="/" class="nav-link sm:mx-1" :aria-current="current === 'overview' ? 'true' : undefined">
                Overview
              </NuxtLink>
            </li>
            <template v-for="chapter in chapters" :key="chapter.id">
              <!-- The chapters are on the first page itself. For the router that is one page, so it cannot say which one is current. -->
              <li v-if="isFirst">
                <NuxtLink :to="`/#${chapter.id}`" class="nav-link sm:mx-1" :aria-current="current === chapter.id ? 'true' : undefined">
                  {{ chapter.name }}
                </NuxtLink>
              </li>
              <ChapterEntry
                v-else :chapter :open="menu === chapter.id" class="nav-link sm:mx-1"
                :aria-current="current === chapter.id ? 'true' : undefined" @update:open="setMenu(chapter.id, $event)"
              />
            </template>
          </ul>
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
      <!-- A narrow screen has the menus in the header for that -->
      <nav v-if="!isFirst" aria-label="Examples" class="sticky top-13 hidden h-[calc(100dvh-3.25rem)] overflow-y-auto py-8 [scrollbar-width:thin] lg:block">
        <div v-for="{ id, name, pages } in chapters" :key="id" class="mt-6 first:mt-0">
          <h2 class="px-2 py-1 kicker text-[12px]!">
            {{ name }}
          </h2>
          <ul>
            <li v-for="{ to, title } in pages" :key="to">
              <NuxtLink :to class="nav-link my-0.5">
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
@media (prefers-reduced-motion: no-preference) {
  .turn { animation: turn 500ms var(--ease) backwards; }
}
@keyframes progress { to { transform: none; } }
@keyframes turn { from { transform: rotate(-90deg) scale(0.4); opacity: 0; } }
</style>
