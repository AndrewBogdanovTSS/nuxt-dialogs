<script setup lang="ts">
const props = defineProps<{ email?: string }>()
defineEmits<{ resolve: [email: string], dismiss: [] }>()
const { closeAll } = useSurfaces()
const name = ref('')
const email = ref(props.email ?? '')
</script>

<template>
  <form class="p-6" @submit.prevent="$emit('resolve', email)">
    <h2 class="text-xl font-semibold">
      New account
    </h2>
    <label class="mt-4 block">
      Name
      <input v-model="name" class="field" name="name" autocomplete="name" required>
    </label>
    <label class="mt-4 block">
      Email
      <input v-model="email" class="field" type="email" name="email" autocomplete="email" required>
    </label>
    <div class="mt-6 flex flex-wrap gap-3">
      <button class="button-main">
        Create it and buy
      </button>
      <button class="button" type="button" @click="$emit('dismiss')">
        Back to the shirt
      </button>
      <button class="button" type="button" @click="closeAll()">
        Leave the shop
      </button>
    </div>
  </form>
</template>
