<script setup lang="ts">
const INSTALL = 'npm install vue-hoverboard'
const isCopied = ref(false)
const copy = async () => {
  await navigator.clipboard.writeText(INSTALL)
  isCopied.value = true
  setTimeout(() => {
    isCopied.value = false
  }, 1500)
}
</script>

<template>
  <ChapterReader>
    <PageHero kicker="Vue · Nuxt · Headless · Typed">
      <template #title>
        Every <RollingWord :words="['modal', 'panel', 'banner', 'toast', 'popover', 'menu', 'tooltip', 'surface']" /><br>above your page
      </template>
      <p>
        Modals, panels, banners, toasts, popovers, menus and tooltips. <code>open()</code> returns a promise with the answer,
        and your own components decide how it looks.
      </p>
      <template #actions>
        <a class="button-main" href="https://github.com/AndrewBogdanovTSS/vue-hoverboard#begin">
          Get started <PageIcon name="arrow" />
        </a>
        <button type="button" class="button font-mono" :aria-label="`Copy ${INSTALL}`" @click="copy">
          {{ INSTALL }} <PageIcon :name="isCopied ? 'check' : 'copy'" />
        </button>
      </template>
    </PageHero>
    <ExampleChapters />
  </ChapterReader>
</template>
