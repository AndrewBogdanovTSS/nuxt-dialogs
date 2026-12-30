<script setup lang="ts">
/** The skill as an agent reads it, with a button that copies the lines which lead an agent to it. */
import skill from '#skills/vue-hoverboard/SKILL.md?raw&highlight'

const { lines } = defineProps<{ lines: string }>()
const emit = defineEmits<{ resolve: [answer: 'copied'], dismiss: [] }>()
const copy = async () => {
  await navigator.clipboard.writeText(lines)
  emit('resolve', 'copied')
}
</script>

<template>
  <div>
    <pre class="whitespace-pre-wrap p-6 text-[13px] text-strong leading-relaxed font-mono" v-html="skill" />
    <footer class="flex justify-end gap-3 px-6 py-4">
      <button class="button" type="button" @click="$emit('dismiss')">
        Close
      </button>
      <button class="button-main" type="button" @click="copy">
        Copy the lines
      </button>
    </footer>
  </div>
</template>
