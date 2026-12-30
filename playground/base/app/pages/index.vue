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
  <main class="min-w-0 py-8 lg:py-12">
    <section class="flex flex-col items-center gap-5 text-center">
      <div class="relative">
        <div class="glow absolute inset-0 rounded-full" aria-hidden="true" />
        <img src="../assets/logo-light.svg" alt="" class="relative w-80 dark:hidden">
        <img src="../assets/logo-dark.svg" alt="" class="relative hidden w-80 dark:block">
      </div>
      <p class="border border-line rounded-full px-3 py-0.5 text-[13px] text-dim font-medium">
        Vue · Nuxt · Headless · Typed
      </p>
      <h1 class="text-[clamp(36px,6vw,60px)] font-medium leading-[1.1] tracking-[-0.02em]">
        Every surface<br><span class="text-primary">above your page</span>
      </h1>
      <p class="max-w-155 text-balance text-lg text-dim">
        Modals, panels, banners, toasts, popovers, menus and tooltips. <code>open()</code> returns a promise with the answer,
        and your own components decide how it looks.
      </p>
      <div class="flex flex-wrap justify-center gap-3">
        <a class="button-main" href="https://github.com/AndrewBogdanovTSS/vue-hoverboard#begin">
          Get started <PageIcon name="arrow" />
        </a>
        <button type="button" class="button font-mono" :aria-label="`Copy ${INSTALL}`" @click="copy">
          {{ INSTALL }} <PageIcon :name="isCopied ? 'check' : 'copy'" />
        </button>
      </div>
    </section>

    <h2 class="mt-14 text-xl font-medium">
      One form on two screens
    </h2>
    <ul class="grid mt-3 gap-4 md:grid-cols-2">
      <li class="card">
        <NuxtLink to="/one-component" class="link font-medium">
          One component
        </NuxtLink>
        <p class="mt-1 text-dim">
          Its CSS follows the width, also while it is open.
        </p>
      </li>
      <li class="card">
        <NuxtLink to="/independent" class="link font-medium">
          Independent components
        </NuxtLink>
        <p class="mt-1 text-dim">
          The width chooses one when the dialog opens, and it stays.
        </p>
      </li>
    </ul>
  </main>
</template>

<style scoped>
/* To a transparent green and not to `transparent`, which would leave a grey ring on a light page */
.glow {
  background: radial-gradient(closest-side, color-mix(in srgb, var(--primary) 30%, transparent), color-mix(in srgb, var(--primary) 0%, transparent));
  filter: blur(40px);
  scale: 1.5;
}
</style>
