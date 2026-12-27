<script setup lang="ts">
defineEmits<{ resolve: [], dismiss: [] }>()
</script>

<template>
  <form class="p-6" @submit.prevent="$emit('resolve')">
    <h2 class="text-xl font-semibold">
      Pay by card
    </h2>
    <div class="mt-4 flex items-end gap-2">
      <label>
        Security code
        <input class="field" name="code" autocomplete="off">
      </label>
      <InfoTip label="What is a security code?" text="The three digits on the back of the card." />
    </div>
    <div class="mt-6 flex justify-end gap-3">
      <button class="button" type="button" @click="$emit('dismiss')">
        Cancel
      </button>
      <button class="button-main">
        Pay
      </button>
    </div>
  </form>
</template>
