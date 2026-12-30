<script setup lang="ts">
/** The first screen: the whole logo behind the title. It gets smaller and bigger slowly, and sinks when the page scrolls. */
defineProps<{ kicker: string }>()
</script>

<template>
  <section id="overview" class="hero">
    <div class="sky" aria-hidden="true">
      <div class="logo">
        <img src="../assets/logo-light.svg" alt="" class="dark:hidden">
        <img src="../assets/logo-dark.svg" alt="" class="hidden dark:block">
      </div>
    </div>
    <div class="column flex flex-col gap-5">
      <div v-reveal class="kicker">
        {{ kicker }}
      </div>
      <h1 v-reveal class="text-[clamp(2.1rem,4.5vw,4rem)] font-normal font-heading leading-[1.16]" style="--i: 1">
        <slot name="title" />
      </h1>
      <div v-reveal class="max-w-140 text-[clamp(1.05rem,2.2vw,1.3rem)] text-dim leading-normal space-y-4" style="--i: 2">
        <slot />
      </div>
      <div v-if="$slots.actions" v-reveal class="flex flex-wrap gap-3" style="--i: 3">
        <slot name="actions" />
      </div>
    </div>
  </section>
</template>

<style scoped>
/* It begins under the header, which is a glass */
.hero {
  position: relative; isolation: isolate; view-timeline: --hero block;
  display: flex; flex-direction: column; justify-content: center;
  min-height: min(86vh, 780px); margin-top: calc(-1 * var(--top)); padding: calc(var(--top) + 40px) 0 40px;
}
.sky { position: absolute; inset: 0; z-index: -1; overflow: clip; pointer-events: none; }
/* A light in the corner, a veil for the text, and the page again at the bottom */
.sky::before, .sky::after { content: ''; position: absolute; inset: 0; }
.sky::before { background: radial-gradient(70% 60% at 82% 18%, color-mix(in srgb, var(--glow) 14%, transparent), transparent 70%); }
.sky::after {
  background:
    linear-gradient(transparent 70%, var(--page)),
    linear-gradient(90deg, color-mix(in srgb, var(--page) 80%, transparent) 40%, transparent 60%);
}
.logo { position: absolute; inset-block: 0; right: max(-9vw, 50vw - 930px); width: min(66vw, 1000px); display: grid; align-items: center; transform-origin: 60% 50%; }
.logo img { width: 100%; }
/* On a narrow screen the logo stands above the text, and nothing covers it */
@media (max-width: 1023px) {
  .hero { justify-content: flex-end; padding-top: calc(var(--top) + min(66vw, 460px)); }
  .logo { inset-block: calc(var(--top) + 8px) auto; right: 0; left: 0; width: min(100%, 700px); margin-inline: auto; }
  .sky::after { background: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .sky { animation: appear 1.2s var(--ease) backwards; }
  .logo { animation: breathe 36s ease-in-out infinite alternate; }
  @supports (animation-timeline: view()) {
    .logo {
      animation: breathe 36s ease-in-out infinite alternate, sink linear both;
      animation-timeline: auto, --hero; animation-range: normal, exit;
    }
  }
}
@keyframes breathe { from { scale: 1; } to { scale: 1.07; } }
@keyframes sink { to { translate: 0 32%; opacity: 0.35; } }
</style>
