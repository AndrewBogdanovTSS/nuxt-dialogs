<script setup lang="ts">
const props = defineProps<{ city?: string }>()
defineEmits<{ resolve: [address: { name: string, street: string, city: string }], dismiss: [] }>()

const address = reactive({ name: '', street: '', city: props.city ?? '' })
</script>

<template>
  <form class="p-6 lg:p-8" @submit.prevent="$emit('resolve', { ...address })">
    <h2 class="text-xl font-semibold">
      Delivery address
    </h2>
    <!-- One column on a narrow screen, two on a wide one -->
    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <label class="lg:col-span-2">
        Name
        <input v-model="address.name" class="field" name="name" autocomplete="name">
      </label>
      <label>
        Street
        <input v-model="address.street" class="field" name="street" autocomplete="street-address">
      </label>
      <label>
        City
        <input v-model="address.city" class="field" name="city" autocomplete="address-level2">
      </label>
    </div>
    <div class="mt-6 flex flex-col-reverse gap-3 lg:flex-row lg:justify-end">
      <button class="button" type="button" @click="$emit('dismiss')">
        Cancel
      </button>
      <button class="button-main">
        Save
      </button>
    </div>
  </form>
</template>
