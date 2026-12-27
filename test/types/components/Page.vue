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
  <!-- @vue-expect-error a component is not what `defineDialog` returns -->
  <DialogHost :dialog="Confirm" />
  <!-- @vue-expect-error it has to name a dialog -->
  <DialogHost />
</template>
