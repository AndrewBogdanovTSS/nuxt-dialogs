<script setup lang="ts">
import type { StyleValue } from 'vue'

/** The beginning of a chapter: a line above its title, and the title. */
const { level = 'h2' } = defineProps<{ kicker: string, level?: 'h1' | 'h2', titleStyle?: StyleValue }>()
</script>

<template>
  <div v-reveal>
    <div class="kicker">
      {{ kicker }}
    </div>
    <component :is="level" class="title" :style="titleStyle">
      <slot />
    </component>
  </div>
</template>

<style scoped>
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
