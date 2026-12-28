<script setup lang="ts">
import { LazyFocusStep, LazyGiftForm, LazySlowForm, NoteForm } from '#components'
import focusStep from '../../components/FocusStep.vue?raw&highlight'
import giftForm from '../../components/GiftForm.vue?raw&highlight'
import source from './focus.vue?raw&highlight'

const title = 'Wrap it as a gift'
const gift = defineSurface(LazyGiftForm, { presentation: 'modal', presentationProps: { title } })
const giftBeside = defineSurface(LazyGiftForm, { presentation: 'sidePanel', presentationProps: { title } })
const note = defineSurface(NoteForm, { presentation: 'modal', presentationProps: { title: 'Your note' } })
const steps = defineSurface(LazyFocusStep, { presentation: 'modal', presentationProps: { title: 'Step 1' } })
const slow = defineSurface(LazySlowForm, { presentation: 'modal', presentationProps: { title: 'Pick a city' } })
const slowShown = defineSurface(LazySlowForm, { presentation: 'skeleton', presentationProps: { title: 'Pick a city' }, whileLoading: 'show' })
const text = ref('')
const { result, show } = useResult()

/** What has the focus, in words. */
const focused = ref('the page')
const look = () => {
  const element = document.activeElement
  focused.value = !element || element === document.body ? 'the page' : element.getAttribute('aria-label') ?? element.getAttribute('name') ?? element.textContent.trim()
}
onMounted(() => {
  const listening = new AbortController()
  for (const name of ['focusin', 'focusout']) document.addEventListener(name, () => setTimeout(look), listening)
  onBeforeUnmount(() => listening.abort())
})
</script>

<template>
  <ExamplePage title="Focus" :result :sources="{ 'focus.vue': source, 'GiftForm.vue': giftForm, 'FocusStep.vue': focusStep }">
    <p>
      The cases where the focus gets lost easily. Try them with <kbd>Tab</kbd>, <kbd>Shift</kbd>+<kbd>Tab</kbd> and <kbd>Escape</kbd>.
    </p>
    <!-- One line: a longer name must not move the page while somebody clicks. Safari can lose that click. -->
    <p class="truncate">
      The focus is on: <strong data-focus>{{ focused }}</strong>
    </p>

    <h2 class="text-xl font-semibold">
      A menu and a hint inside
    </h2>
    <p>
      <kbd>Tab</kbd> reaches the menu and does not leave the modal. <kbd>Escape</kbd> closes only what is on top. The side panel does not
      hold the focus, but <kbd>Escape</kbd> works in the same way.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(gift.open())">
        In a modal
      </button>
      <button class="button" @click="show(giftBeside.open())">
        In a side panel
      </button>
    </div>

    <h2 class="text-xl font-semibold">
      A closed dialog that stays in the page
    </h2>
    <p>It is in the page between these two buttons, with a field. <kbd>Tab</kbd> goes from one button to the other.</p>
    <div class="flex flex-wrap gap-3">
      <button class="button" @click="show(note.open())">
        Write a note
      </button>
      <SurfaceHost :surface="note" keep-mounted>
        <label>
          Note
          <input v-model="text" class="field" name="note">
        </label>
      </SurfaceHost>
      <button class="button" @click="text = ''">
        Clear the note
      </button>
    </div>

    <h2 class="text-xl font-semibold">
      The button that opened it is gone
    </h2>
    <p>
      A step takes the place of the one before, or stays when that one closes. The button in the closed step is gone, so the focus returns to
      this one.
    </p>
    <button class="button" @click="show(steps.open({ step: 1 }))">
      First step
    </button>

    <h2 class="text-xl font-semibold">
      Slow content
    </h2>
    <p>
      Until the window shows, the focus stays on the button. A window that shows before its content takes the focus itself, and
      <kbd>Tab</kbd> goes to the content as soon as it is there.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button" :aria-disabled="slow.isLoading" @click="slow.isLoading || show(slow.open())">
        Wait for it
      </button>
      <button class="button" :aria-disabled="slowShown.isLoading" @click="slowShown.isLoading || show(slowShown.open())">
        Show the window first
      </button>
    </div>
  </ExamplePage>
</template>
