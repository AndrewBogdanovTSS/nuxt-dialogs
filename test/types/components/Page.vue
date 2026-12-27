<script setup lang="ts">
import { defineDialog, DialogHost } from 'nuxt-dialogs/runtime'
import Confirm from './Confirm.vue'
import Pick from './Pick.vue'

const confirm = defineDialog(Confirm)
const pick = defineDialog(Pick)
</script>

<template>
  <DialogHost :dialog="confirm" />
  <DialogHost :dialog="pick">
    <p>From the page</p>
  </DialogHost>
  <DialogHost :dialog="confirm" :props="{ message: 'Delete?' }" keep-mounted />
  <DialogHost :dialog="confirm" :props="{ danger: true }" />
  <!-- @vue-expect-error the type is wrong -->
  <DialogHost :dialog="confirm" :props="{ message: 1 }" />
  <!-- @vue-expect-error there is no such prop -->
  <DialogHost :dialog="confirm" :props="{ title: 'Sure?' }" />
  <!-- @vue-expect-error a component is not what `defineDialog` returns -->
  <DialogHost :dialog="Confirm" />
  <!-- @vue-expect-error it has to name a dialog -->
  <DialogHost />
</template>
