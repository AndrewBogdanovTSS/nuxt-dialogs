<script setup lang="ts">
import architecture from '../../architecture.ts?raw&highlight'
import partBox from '../../components/PartBox.vue?raw&highlight'
import source from './parts.vue?raw&highlight'
import { groups } from '../../architecture'
import type { Owner } from '../../architecture'

/** What goes from one to the next, and what comes back. */
const flow: { name: string, owner: Owner, what: string, forth?: string, back?: string }[] = [
  { name: 'Your page', owner: 'app', what: 'Calls open() and waits for the answer', forth: 'props, options', back: 'a promise' },
  { name: 'The stack', owner: 'package', what: 'Knows what is open, and in which order', forth: 'an entry', back: 'the answer' },
  { name: 'A host', owner: 'package', what: 'Renders each entry with its wrappers', forth: 'props, context', back: 'events' },
  { name: 'Your window and content', owner: 'app', what: 'Have the elements, the focus and the look' }
]

const files = Object.values(groups).flat()
const nameOf = (file: string) => file.replace('core/', '')
const chosen = ref('core/app.ts')
const current = computed(() => files.find(({ file }) => file === chosen.value))
const users = computed(() => files.filter(({ uses }) => uses.includes(chosen.value)).map(({ file }) => file))
const REPOSITORY = 'https://github.com/AndrewBogdanovTSS/vue-hoverboard/blob/main/src/'
</script>

<template>
  <ExamplePage title="Parts" :result="null" :sources="{ 'parts.vue': source, 'architecture.ts': architecture, 'PartBox.vue': partBox }">
    <p>
      The package stands between a call and a component. It keeps the order and the answers, and the look is yours. Your page never
      meets the host, and your component never meets the stack:
    </p>
    <ol class="flex flex-col gap-2 lg:flex-row">
      <template v-for="{ name, owner, what, forth, back } in flow" :key="name">
        <li class="flex-1 [&>div]:h-full">
          <PartBox :name :owner :what />
        </li>
        <li v-if="forth" class="flex justify-center gap-8 text-xs text-dim lg:w-20 lg:flex-col lg:gap-4 lg:text-center">
          <span class="flex items-center gap-1 lg:flex-col">
            <PageIcon name="arrow" class="rotate-90 text-lg text-primary lg:rotate-0" /> {{ forth }}
          </span>
          <span class="flex items-center gap-1 lg:flex-col">
            <PageIcon name="arrow" class="text-lg text-primary -rotate-90 lg:rotate-180" /> {{ back }}
          </span>
        </li>
      </template>
    </ol>

    <h2 class="pt-4 text-xl font-heading">
      The files
    </h2>
    <p>
      Choose a file of <code>src/</code> to see which others it uses, and which ones use it. The first entry imports only
      <code>vue</code>, and only <code>nuxt.ts</code> needs Nuxt.
    </p>
    <div class="grid gap-4 md:grid-cols-2">
      <section v-for="(own, group) in groups" :key="group" class="border border-line rounded-lg bg-page p-3">
        <h3 class="text-sm font-medium">
          {{ group }}
        </h3>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li v-for="{ file } in own" :key="file">
            <button
              type="button" :aria-pressed="file === chosen" @click="chosen = file"
              class="cursor-pointer border rounded-md px-2 py-1 text-left text-sm font-mono transition-colors duration-350"
              :class="file === chosen ? 'border-primary bg-primary text-on-primary'
                : current?.uses.includes(file) ? 'border-primary bg-primary/10 text-strong'
                  : users.includes(file) ? 'border-dashed border-strong text-strong' : 'border-line text-dim hover:text-strong'"
            >
              {{ nameOf(file) }}
              <span v-if="current?.uses.includes(file)" class="block text-xs font-sans">used by {{ nameOf(chosen) }}</span>
              <span v-else-if="users.includes(file)" class="block text-xs font-sans">uses {{ nameOf(chosen) }}</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
    <div v-if="current" role="status" class="border border-line rounded-lg bg-page p-4 text-sm space-y-2">
      <p>
        <a :href="`${REPOSITORY}${current.file}`" class="link font-mono">{{ current.file }}</a>
      </p>
      <p>{{ current.what }}</p>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-dim">
        <dt>Uses</dt>
        <dd>{{ current.uses.map(nameOf).join(', ') || 'No other file' }}</dd>
        <dt>Used by</dt>
        <dd>{{ users.map(nameOf).join(', ') || 'No other file' }}</dd>
      </dl>
    </div>
  </ExamplePage>
</template>
