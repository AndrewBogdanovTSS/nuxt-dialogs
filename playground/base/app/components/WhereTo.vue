<script setup lang="ts">
defineEmits<{ dismiss: [] }>()
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Where to?
    </h2>
    <ul class="mt-4 space-y-2">
      <li>
        <NuxtLink :to="{ query: { step: '2' } }" class="link">
          A new query
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/" class="link">
          Another page
        </NuxtLink>
      </li>
    </ul>
    <button class="button mt-6" type="button" @click="$emit('dismiss')">
      Close
    </button>
  </div>
</template>
