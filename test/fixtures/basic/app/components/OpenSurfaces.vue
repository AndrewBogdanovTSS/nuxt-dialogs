<script setup lang="ts">
// Long enough for another request to come in between
const { stack } = useSurfaces()
await new Promise((resolve) => setTimeout(resolve, import.meta.server ? 50 : 0))
const shown = useState('shown', () => stack.value.map(({ content }) => 'message' in content.props ? content.props.message : '').join())
</script>

<template>
  <i>{{ shown }}</i>
</template>
