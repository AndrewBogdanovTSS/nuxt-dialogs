<script setup lang="ts">
/** Rolls through the words to the last one, which then fills with green from below, behind a wave. Only the last one is read out. */
const { words } = defineProps<{ words: string[] }>()
const last = computed(() => words.at(-1))
</script>

<template>
  <span class="sr-only">{{ last }}</span>
  <span class="roll" aria-hidden="true" :style="{ '--steps': words.length - 1 }">
    <span class="strip">
      <span v-for="word in words" :key="word" :data-text="word">{{ word }}</span>
    </span>
  </span>
</template>

<style scoped>
@property --fill { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --drift { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --edge { syntax: '<percentage>'; inherits: false; initial-value: 0%; }

/* The style is the end of the motion: the last word, in green. So it needs no script, and no motion either. */
.roll {
  /* As high as its line and at the top of it, so its words stand on the same line as the text around it */
  display: inline-block; overflow: hidden; height: 1lh; vertical-align: top;
  mask-image: linear-gradient(transparent, #000 var(--edge), #000 calc(100% - var(--edge)), transparent);
}
.strip { display: flex; flex-direction: column; transform: translateY(calc(var(--steps) * -1lh)); }
.strip span { height: 1lh; white-space: nowrap; }
.strip span:last-child { position: relative; color: var(--primary); }

@media (prefers-reduced-motion: no-preference) {
  .roll { animation: clear 300ms 3.4s backwards; }
  .strip { animation: roll 2.8s cubic-bezier(0.65, 0, 0.35, 1) 650ms backwards; }
  .strip span:last-child { animation: plain 5.2s step-end backwards; }
  .strip span:last-child::after {
    /* One period of the wave, filled below. Under it the solid part is three lines high, so that it always gets to the bottom. */
    --crest: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 16' preserveAspectRatio='none'%3E%3Cpath d='M0 8Q40 0 80 8T160 8V16H0Z'/%3E%3C/svg%3E");
    content: attr(data-text); position: absolute; inset: 0; color: var(--primary); --fill: -0.3em;
    mask: var(--crest) var(--drift) calc(var(--fill) - 0.2em + 1px) / 1.3em 0.2em repeat-x, linear-gradient(#000, #000) 0 var(--fill) / 100% 300% no-repeat;
    animation: fill 1.7s cubic-bezier(0.35, 0.1, 0.25, 1) 3.5s backwards, drift 1.1s linear 5;
  }
}
@keyframes roll { from { transform: none; } }
@keyframes clear { from { --edge: 22%; } }
@keyframes plain { from { color: inherit; } }
@keyframes fill { from { --fill: 1.4em; } }
@keyframes drift { to { --drift: -1.3em; } }
</style>
