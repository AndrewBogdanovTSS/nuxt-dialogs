<script setup lang="ts">
/** Brings its own window, so no presentation stands around it. */
defineEmits<{ dismiss: [] }>()
const sizes = { S: '86 to 92', M: '93 to 99', L: '100 to 106', XL: '107 to 113' }
</script>

<template>
  <BaseDialog title="Size guide" class="inset-0 m-auto h-fit max-h-[90dvh] w-100 max-w-[calc(100vw-2rem)] rounded-lg" @dismiss="$emit('dismiss')">
    <div class="p-6">
      <h2 class="text-xl font-semibold">
        Size guide
      </h2>
      <table class="mt-4 w-full text-left">
        <thead>
          <tr>
            <th class="py-1">
              Size
            </th>
            <th class="py-1">
              Chest in cm
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(chest, size) in sizes" :key="size" class="border-t border-neutral-200 dark:border-neutral-800">
            <td class="py-1">
              {{ size }}
            </td>
            <td class="py-1">
              {{ chest }}
            </td>
          </tr>
        </tbody>
      </table>
      <button class="button mt-6" type="button" @click="$emit('dismiss')">
        Close
      </button>
    </div>
  </BaseDialog>
</template>
