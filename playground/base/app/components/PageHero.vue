<script setup lang="ts">
/**
 * The first screen. The whole logo is its background: far away, so it is small, high and dim, and its lower part goes
 * under the text. It breathes slowly, and sinks when the page scrolls.
 */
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
      <div v-reveal class="kicker text-fg!">
        {{ kicker }}
      </div>
      <h1 v-reveal class="text-[clamp(2.1rem,4.5vw,4rem)] font-normal font-heading leading-[1.16]" style="--i: 1">
        <slot name="title" />
      </h1>
      <div v-reveal class="max-w-140 text-[clamp(1.05rem,2.2vw,1.3rem)] leading-normal space-y-4" style="--i: 2">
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
  display: flex; flex-direction: column; justify-content: flex-end;
  min-height: min(86vh, 780px); margin-top: calc(-1 * var(--top)); padding-block: calc(var(--top) + 162px) clamp(48px, 9vh, 88px);
}
/* A light in the corner */
.sky {
  position: absolute; inset: 0; z-index: -1; overflow: clip; pointer-events: none;
  background: radial-gradient(70% 60% at 82% 18%, color-mix(in srgb, var(--glow) 14%, transparent), transparent 70%);
}
/* The logo goes into the page over the whole height, so nobody sees where that begins, and the text has a quiet ground */
.sky::after { content: ''; position: absolute; inset: var(--top) 0 0; background: linear-gradient(transparent, var(--page)); }
/* The nose of the board is near the right edge of the column. The picture goes on after it, for the light. */
.logo {
  --width: clamp(440px, 68vw, 880px);
  position: absolute; top: calc(var(--top) + var(--width) / 32); right: calc(max(4vw, 50% - 550px) - var(--width) / 8); width: var(--width);
}
.logo img { width: 100%; opacity: 0.6; }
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
