<script setup lang="ts">
import { LazyNoteForm, LazyShopName } from '#components'
import noteForm from '../../components/NoteForm.vue?raw&highlight'
import shopName from '../../components/ShopName.vue?raw&highlight'
import source from './host.vue?raw&highlight'

const note = defineSurface(LazyNoteForm, { presentation: 'modal', presentationProps: { title: 'Your note' } })
const here = defineSurface(LazyShopName, { presentation: 'modal', presentationProps: { title: 'Who provides?' } })
const elsewhere = defineSurface(LazyShopName, { presentation: 'modal', presentationProps: { title: 'Who provides?' } })
const text = ref('')
provide('shop', 'this page')
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Host" :result :sources="{ 'host.vue': source, 'NoteForm.vue': noteForm, 'ShopName.vue': shopName }">
    <p>
      A surface needs no place in a template: the package renders it at the end of the app. A <code>&lt;SurfaceHost&gt;</code> gives it a
      place in the page, and then it can have a slot and see what the page provides.
    </p>
    <button class="button-main" @click="show(note.open())">
      Write a note
    </button>
    <p>
      The field is in the slot, so it shares the state of the page. You wrote: <strong>{{ text || 'nothing yet' }}</strong>
    </p>
    <p>
      The window around it has a prop too: <code>title</code>, its name for a screen reader. Three places can give it, and the last one
      wins: <code>defineSurface()</code>, the host with <code>:presentation-props</code>, and <code>open()</code>. The host gives your
      text, so the name changes while you write.
    </p>
    <button class="button" @click="show(note.open({}, { presentationProps: { title: 'For the courier' } }))">
      With a title from open()
    </button>
    <div class="flex flex-wrap gap-3">
      <button class="button" @click="show(here.open())">
        With a host here
      </button>
      <button class="button" @click="show(elsewhere.open())">
        Without one
      </button>
    </div>
    <SurfaceHost :surface="note" :presentation-props="text ? { title: `Your note: ${text}` } : undefined">
      <label>
        Note
        <input v-model="text" class="field" name="note">
      </label>
    </SurfaceHost>
    <SurfaceHost :surface="here" />
  </ExamplePage>
</template>
