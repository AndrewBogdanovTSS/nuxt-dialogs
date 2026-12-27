<script setup lang="ts">
/** Emits nothing itself. The type of the answer is here, and the button deep inside gives it. */
defineEmits<{ resolve: [order: number], dismiss: [] }>()
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold">
      Your order
    </h2>
    <OrderTotal class="mt-4" />
  </div>
</template>
