<script setup lang="ts">
import type { SurfaceResult } from 'vue-hoverboard'

/** One example: what it shows, the result of `open()` and the code. */
defineProps<{
  title: string
  result?: SurfaceResult | 'waiting'
  /** What a presentation does for people who do not use a mouse. */
  facts?: Record<string, string>
  /** The code by file name. What another playground can replace is imported with `~`, so that it shows its own. */
  sources: Record<string, string>
}>()

/** An error has nothing that JSON shows. */
const textOf = (value: unknown) => JSON.stringify(value, (_key, part: unknown) => part instanceof Error ? part.message : part, 2)
</script>

<template>
  <main class="mx-auto w-full max-w-4xl min-w-0 p-6 lg:p-10">
    <h1 class="text-3xl font-semibold">
      {{ title }}
    </h1>
    <div class="mt-4 max-w-2xl leading-relaxed space-y-4">
      <slot />
    </div>

    <dl v-if="facts" class="mt-8 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
      <template v-for="(fact, name) in facts" :key="name">
        <dt class="font-medium">
          {{ name }}
        </dt>
        <dd>{{ fact }}</dd>
      </template>
    </dl>

    <h2 class="mt-10 text-xl font-semibold">
      What <code>open()</code> returned
    </h2>
    <output class="mt-3 block overflow-x-auto rounded-md border border-slate-200 bg-white p-4 text-sm font-mono whitespace-pre">{{
      result === undefined ? 'Nobody has opened it yet' : result === 'waiting' ? 'It is open' : textOf(result)
    }}</output>

    <h2 class="mt-10 text-xl font-semibold">
      Source
    </h2>
    <details v-for="(code, file, index) in sources" :key="file" :open="index === 0" class="mt-3 rounded-md border border-slate-200 bg-white">
      <summary class="cursor-pointer px-4 py-2 text-sm font-mono">
        {{ file }}
      </summary>
      <pre class="overflow-x-auto border-t border-slate-200 p-4 text-sm">{{ code }}</pre>
    </details>
  </main>
</template>
