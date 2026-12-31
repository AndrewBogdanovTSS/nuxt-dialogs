<script setup lang="ts">
import { LazyLifeForm } from '#components'
import lifeForm from '../../components/LifeForm.vue?raw&highlight'
import source from './life.vue?raw&highlight'

const life = defineSurface(LazyLifeForm, { presentation: 'modal', presentationProps: { title: 'Shall we go on?' }, once: true })
const { result, show } = useResult()

type Moment = 'open' | 'hook' | 'shown' | 'answered' | 'settled' | 'closed' | 'gone'
/** When each moment came, in milliseconds after the click. */
const times = ref<Partial<Record<Moment, number>>>({})
let begin = 0
const mark = (moment: Moment) => {
  times.value[moment] = Math.round(performance.now() - begin)
}

const { hook } = useNuxtApp()
const stops = [
  hook('surface:open', ({ content }) => {
    if (content.surface === life) mark('hook')
  }),
  hook('surface:close', ({ content }) => {
    if (content.surface === life) mark('closed')
  })
]
onBeforeUnmount(() => {
  for (const stop of stops) stop()
})

const start = async () => {
  begin = performance.now()
  times.value = {}
  mark('open')
  const answer = life.open({ onStep: mark })
  void show(answer)
  await answer
  mark('settled')
}

const lanes = ['Your page', 'The stack', 'A host', 'Window and content']
/** From one lane to another, or something that one of them does. Those with a `moment` get their time from the real surface. */
const steps: { from: number, to: number, what: string, moment?: Moment }[] = [
  { from: 0, to: 1, what: 'open(props, options)', moment: 'open' },
  { from: 1, to: 1, what: 'Chooses the window, and remembers the focus and the anchor. A wrong name is an error here' },
  { from: 1, to: 1, what: 'The entry is in the stack. The hook surface:open', moment: 'hook' },
  { from: 1, to: 0, what: 'a promise' },
  { from: 1, to: 2, what: 'the new entry' },
  { from: 2, to: 2, what: 'Loads the code of the window and of the content at once. isLoading is true' },
  { from: 2, to: 3, what: 'mounts both, and they come in', moment: 'shown' },
  { from: 3, to: 3, what: 'The window takes the focus' },
  { from: 3, to: 2, what: 'resolve, or dismiss', moment: 'answered' },
  { from: 2, to: 1, what: 'ends the entry' },
  { from: 1, to: 1, what: 'The entry is out of the stack' },
  { from: 1, to: 0, what: 'the promise has its answer', moment: 'settled' },
  { from: 1, to: 1, what: 'The hook surface:close', moment: 'closed' },
  { from: 1, to: 2, what: 'the entry is gone' },
  { from: 2, to: 3, what: 'open is false, and they leave' },
  { from: 3, to: 3, what: 'The window gives the focus back. Props and state stay until the end' },
  { from: 2, to: 3, what: 'unmounts both', moment: 'gone' }
]
/** An arrow goes from the middle of a lane to the middle of another one, and a note stands in its lane. */
const placeOf = ({ from, to }: { from: number, to: number }) => from === to
  ? `${from * 2 + 1} / span 2`
  : `${Math.min(from, to) * 2 + 2} / ${Math.max(from, to) * 2 + 2}`

const endings = [
  { who: 'Your component emits resolve', reason: 'resolved' },
  { who: 'Your component or its window emits dismiss, or the user goes back', reason: 'user' },
  { who: 'close(), closeTop(), closeAll(), or the model of a host is false', reason: 'close' },
  { who: 'Another surface takes its place', reason: 'replaced' },
  { who: 'The app goes to another path', reason: 'navigation' },
  { who: 'Its host, its anchor or the surface around it leaves the page', reason: 'unmounted' },
  { who: 'It fails before anybody has seen it, or nothing is left of it', reason: 'error' }
]
</script>

<template>
  <ExamplePage title="Life of a surface" :result :sources="{ 'life.vue': source, 'LifeForm.vue': lifeForm }">
    <p>
      From the call to the last moment. Open one and answer it: the steps that this page can see get their time, in milliseconds after
      your click. The answer is there before the window has left.
    </p>
    <button class="button-main" :aria-disabled="life.isLoading" @click="start">
      {{ life.isLoading ? 'Loading' : 'Open one' }}
    </button>
    <!-- Its own scrollbar on a narrow screen: four lanes need their width -->
    <div class="overflow-x-auto" tabindex="0" role="group" aria-label="The steps, from the top to the bottom">
      <div class="lanes min-w-180 pb-3">
        <ul class="grid grid-cols-4 gap-3" aria-hidden="true">
          <li
            v-for="(lane, index) in lanes" :key="lane" class="border rounded-lg bg-page p-2 text-center text-sm text-strong font-medium"
            :class="index === 0 || index === 3 ? 'border-strong' : 'border-primary'"
          >
            {{ lane }}
          </li>
        </ul>
        <ol class="mt-3 text-xs space-y-2">
          <li v-for="(step, index) in steps" :key="index" class="relative grid grid-cols-8">
            <div :style="{ gridColumn: placeOf(step) }" :class="step.from === step.to ? 'mx-2 border border-line rounded-lg bg-page p-2 text-center' : 'px-3 text-center'">
              <span class="sr-only">{{ lanes[step.from] }}{{ step.from === step.to ? '' : ` to ${lanes[step.to]}` }}: </span>
              <span :class="step.from === step.to ? 'text-dim' : 'text-strong'">{{ step.what }}</span>
              <strong v-if="step.moment" class="ml-1 whitespace-nowrap text-primary! font-mono" :data-moment="step.moment">{{
                times[step.moment] === undefined ? '' : `${times[step.moment]} ms`
              }}</strong>
              <div v-if="step.from !== step.to" class="line" :class="{ back: step.to < step.from }" />
            </div>
          </li>
        </ol>
      </div>
    </div>

    <h2 class="pt-4 text-xl font-heading">
      Many ways to end, one door
    </h2>
    <p>
      Whatever ends a surface goes through the same function of its entry, and only the first call counts. So the promise always settles, and it
      settles once. On the server nothing opens: the promise settles at once with the reason <code>ssr</code>.
    </p>
    <div class="grid items-center gap-3 text-sm md:grid-cols-[minmax(0,3fr)_auto_minmax(0,2fr)]">
      <ul class="space-y-2">
        <li v-for="{ who, reason } in endings" :key="reason" class="flex items-center justify-between gap-3 border border-line rounded-lg bg-page px-3 py-2">
          <span class="text-dim">{{ who }}</span> <code>{{ reason }}</code>
        </li>
      </ul>
      <PageIcon name="arrow" class="mx-auto rotate-90 text-3xl text-primary md:rotate-0" />
      <PartBox name="The entry in stack.ts" owner="package">
        <ol class="ml-5 mt-2 list-decimal text-dim space-y-1">
          <li>It leaves the stack.</li>
          <li>The promise gets <code>status</code>, with the value or the reason.</li>
          <li>The hook <code>surface:close</code> runs.</li>
          <li>The surfaces that stand at an element inside of it close too.</li>
        </ol>
      </PartBox>
    </div>
  </ExamplePage>
</template>

<style scoped>
/* A line down the middle of each lane, behind the steps */
.lanes {
  background: repeating-linear-gradient(to right, transparent 0 calc(12.5% - 1px), var(--line) calc(12.5% - 1px) 12.5%, transparent 12.5% 25%);
}
/* An arrow: a line with its head at one end */
.line { position: relative; margin: 0.25rem -0.75rem 0; border-top: 1px solid var(--primary); }
.line::after {
  content: ''; position: absolute; top: -4px; right: 1px; width: 7px; height: 7px;
  border: solid var(--primary); border-width: 1px 1px 0 0; rotate: 45deg;
}
.line.back::after { right: auto; left: 1px; rotate: -135deg; }
</style>
