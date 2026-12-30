<script setup lang="ts">
defineEmits<{ resolve: [email: string], dismiss: [], register: [email: string] }>()
const email = ref('')
</script>

<template>
  <form class="p-6" @submit.prevent="$emit('resolve', email)">
    <h2 class="text-xl font-semibold">
      Sign in
    </h2>
    <label class="mt-4 block">
      Email
      <input v-model="email" class="field" type="email" name="email" autocomplete="email" required>
    </label>
    <div class="mt-6 flex flex-wrap gap-3">
      <button class="button-main">
        Sign in and buy
      </button>
      <button class="button" type="button" @click="$emit('register', email)">
        New here?
      </button>
    </div>
  </form>
</template>
