<script setup lang="ts">
import { ref } from 'vue'
import { defineDialog, DialogHost } from 'nuxt-dialogs/runtime'
import Confirm from './Confirm.vue'
import Pick from './Pick.vue'

const confirm = defineDialog(Confirm)
const pick = defineDialog(Pick)
const isOpen = ref(false)
const text = ref('')
const onAnswer = (_answer: boolean) => {}
const onText = (_text: string) => {}
</script>

<template>
  <DialogHost :dialog="confirm" />
  <DialogHost :dialog="pick">
    <p>From the page</p>
  </DialogHost>
  <DialogHost :dialog="confirm" :props="{ message: 'Delete?' }" keep-mounted />
  <DialogHost :dialog="confirm" :props="{ danger: true }" />
  <DialogHost
    v-model:open="isOpen"
    :dialog="confirm"
    @result="(result) => { if (result.status === 'resolved') onAnswer(result.value) }"
  />
  <!-- @vue-expect-error the model is a boolean -->
  <DialogHost v-model:open="text" :dialog="confirm" />
  <!-- @vue-expect-error the value is a boolean -->
  <DialogHost :dialog="confirm" @result="(result) => { if (result.status === 'resolved') onText(result.value) }" />
  <!-- @vue-expect-error the type is wrong -->
  <DialogHost :dialog="confirm" :props="{ message: 1 }" />
  <!-- @vue-expect-error there is no such prop -->
  <DialogHost :dialog="confirm" :props="{ title: 'Sure?' }" />
  <!-- @vue-expect-error a component is not what `defineDialog` returns -->
  <DialogHost :dialog="Confirm" />
  <!-- @vue-expect-error it has to name a dialog -->
  <DialogHost />
</template>
