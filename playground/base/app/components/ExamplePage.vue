<script setup lang="ts">
import type { SurfaceResult } from 'vue-hoverboard'

/** One example: what it shows, the result of `open()` and the code. */
const { result } = defineProps<{
  title: string
  /** `null` for a page that opens nothing. */
  result?: SurfaceResult | 'waiting' | null
  /** What a presentation does for people who do not use a mouse. */
  facts?: Record<string, string>
  /** The code by file name, from an import with `?raw&highlight`. What another playground can replace is imported with `~`, so that it shows its own. */
  sources: Record<string, string>
}>()

const path = plainPath(useRoute().path)
const chapter = useChapters().chapterOf(path)
const { styleOf } = useGrowing()
/** An error has nothing that JSON shows. */
const textOf = (value: unknown) => JSON.stringify(value, (_key, part: unknown) => part instanceof Error ? part.message : part, 2)
const shown = computed(() => result === undefined ? 'Nobody has opened it yet' : result === 'waiting' ? 'It is open' : textOf(result))
</script>

<template>
  <main class="min-w-0 py-8 lg:py-12">
    <ChapterHead level="h1" :kicker="chapter?.name ?? 'Example'" :title-style="styleOf(path)">
      {{ title }}
    </ChapterHead>
    <!-- It only appears and does not rise: a surface can stand in it, and that must not move with it -->
    <div v-reveal class="card mt-8 leading-relaxed space-y-4 [&>p]:max-w-[65ch] [&>p]:text-dim" style="--i: 1; --reveal: appear">
      <slot />
    </div>

    <dl v-if="facts" class="grid mt-3 gap-3 text-[15px] sm:grid-cols-2">
      <div v-for="(fact, name, index) in facts" :key="name" v-reveal class="border border-line rounded-xl bg-muted px-4.5 py-3.5" :style="{ '--i': index % 2 + 2 }">
        <dt class="text-[13px] text-dim">
          {{ name }}
        </dt>
        <dd class="mt-0.5 text-strong leading-snug">
          {{ fact }}
        </dd>
      </div>
    </dl>

    <template v-if="result !== null">
      <h2 v-reveal class="mt-12 text-xl font-heading">
        What <code>open()</code> returned
      </h2>
      <!-- The element stays, so that a screen reader hears the change. What is in it comes in anew. -->
      <output class="code-block mt-3 block whitespace-pre"><span :key="shown" class="swap">{{ shown }}</span></output>
    </template>

    <h2 v-reveal class="mt-12 text-xl font-heading">
      Source
    </h2>
    <details v-for="(code, file, index) in sources" :key="file" v-reveal :open="index === 0" class="drawer mt-3 border border-line rounded-xl bg-muted">
      <summary class="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-strong font-mono">
        {{ file }}
      </summary>
      <pre class="overflow-x-auto border-t border-line p-4 text-[13px] text-strong leading-relaxed font-mono" v-html="code" />
    </details>
  </main>
</template>

<style scoped>
.swap { display: inline-block; }
summary::-webkit-details-marker { display: none; }
summary::before {
  content: '+'; flex: none; display: grid; place-items: center; width: 22px; height: 22px; border: 1px solid var(--line); border-radius: 50%;
  font: 400 1rem / 1 'Outfit Variable', sans-serif; transition: transform 350ms var(--ease), border-color 350ms var(--ease);
}
summary:hover::before { border-color: var(--glow); }
.drawer[open] > summary::before { transform: rotate(45deg); }
@media (prefers-reduced-motion: no-preference) {
  .swap { animation: swap 500ms var(--ease); }
  .drawer[open] > pre { animation: open 450ms var(--ease); }
}
@media (prefers-reduced-motion: reduce) {
  summary::before { transition: none; }
}
@keyframes swap { from { opacity: 0; transform: translateY(10px); } }
@keyframes open { from { opacity: 0; transform: translateY(-6px); } }
</style>
