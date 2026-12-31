<script setup lang="ts">
import type { SurfaceResult } from 'vue-hoverboard'

/** One example: what it shows, the result of `open()` and the code. */
defineProps<{
  title: string
  /** `null` for a page that opens nothing. */
  result?: SurfaceResult | 'waiting' | null
  /** What a presentation does for people who do not use a mouse. */
  facts?: Record<string, string>
  /** The code by file name, from an import with `?raw&highlight`. What another playground can replace is imported with `~`, so that it shows its own. */
  sources: Record<string, string>
}>()

/** An error has nothing that JSON shows. */
const textOf = (value: unknown) => JSON.stringify(value, (_key, part: unknown) => part instanceof Error ? part.message : part, 2)
</script>

<template>
  <main class="min-w-0 py-8 lg:py-12">
    <h1 class="text-3xl font-medium tracking-tight lg:text-4xl">
      {{ title }}
    </h1>
    <div class="card mt-6 leading-relaxed space-y-4 [&>p]:max-w-[65ch] [&>p]:text-dim">
      <slot />
    </div>

    <dl v-if="facts" class="mt-4 text-sm space-y-2">
      <div v-for="(fact, name) in facts" :key="name" class="gap-4 rounded-md bg-muted px-4 py-2.5 sm:flex">
        <dt class="w-20 shrink-0 text-dim">
          {{ name }}
        </dt>
        <dd class="text-strong">
          {{ fact }}
        </dd>
      </div>
    </dl>

    <template v-if="result !== null">
      <h2 class="mt-10 text-xl font-medium">
        What <code>open()</code> returned
      </h2>
      <output class="code-block mt-3 block whitespace-pre">{{
        result === undefined ? 'Nobody has opened it yet' : result === 'waiting' ? 'It is open' : textOf(result)
      }}</output>
    </template>

    <h2 class="mt-10 text-xl font-medium">
      Source
    </h2>
    <details v-for="(code, file, index) in sources" :key="file" :open="index === 0" class="group mt-3">
      <summary class="flex cursor-pointer list-none items-center gap-2 rounded-md border border-line px-4 py-2.5 text-sm text-strong font-mono transition-colors group-open:rounded-b-none hover:bg-muted">
        <PageIcon name="open" class="text-dim transition-transform group-open:rotate-90" />
        {{ file }}
      </summary>
      <pre class="code-block border-t-0 rounded-t-none" v-html="code" />
    </details>
  </main>
</template>
