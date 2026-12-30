<script setup lang="ts">
/** The beginning of a chapter: its number, a line above its title, and the title. */
const { number, level = 'h2' } = defineProps<{ number: number, kicker: string, level?: 'h1' | 'h2' }>()
</script>

<template>
  <div v-reveal class="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-5">
    <span class="number" aria-hidden="true">{{ String(number).padStart(2, '0') }}</span>
    <div>
      <div class="kicker">
        {{ kicker }}
      </div>
      <component :is="level" class="title">
        <slot />
      </component>
    </div>
  </div>
</template>

<style scoped>
.number {
  font: 400 clamp(3rem, 9vw, 6.2rem) / 0.8 'Bruno Ace', sans-serif;
  color: transparent; -webkit-text-stroke: 1px color-mix(in srgb, var(--glow) 65%, var(--dim));
}
.title {
  position: relative; width: fit-content; margin-top: 6px; padding-bottom: 10px;
  font: 400 clamp(1.35rem, 4vw, 2.3rem) / 1.15 'Bruno Ace', 'Outfit Variable', sans-serif;
}
.title::after { content: ''; position: absolute; left: 0; bottom: 0; width: 72px; height: 2px; background: var(--glow); transform-origin: left; }
@media (prefers-reduced-motion: no-preference) {
  .title::after { animation: grow 900ms var(--ease) 250ms backwards; }
  [data-reveal='below'] .title::after { animation: none; }
}
@keyframes grow { from { transform: scaleX(0); } }
</style>
