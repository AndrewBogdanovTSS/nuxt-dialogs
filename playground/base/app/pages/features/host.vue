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
    <div class="flex flex-wrap gap-3">
      <button class="button" @click="show(here.open())">
        With a host here
      </button>
      <button class="button" @click="show(elsewhere.open())">
        Without one
      </button>
    </div>
    <SurfaceHost :surface="note">
      <label>
        Note
        <input v-model="text" class="field" name="note">
      </label>
    </SurfaceHost>
    <SurfaceHost :surface="here" />
  </ExamplePage>
</template>
