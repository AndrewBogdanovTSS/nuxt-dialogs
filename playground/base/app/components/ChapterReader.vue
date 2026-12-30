<script setup lang="ts">
/** The first page. It tells the header which of its chapters somebody is reading. */
const { reading } = useChapters()
const main = useTemplateRef('main')

onMounted(() => {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) reading.value = target.id
  }, { rootMargin: '-35% 0px -60% 0px' })
  for (const chapter of main.value?.querySelectorAll('section[id]') ?? []) observer.observe(chapter)
  onBeforeUnmount(() => observer.disconnect())
})
</script>

<template>
  <main ref="main">
    <slot />
  </main>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  :global(html:has(#overview)) { scroll-behavior: smooth; }
}
</style>
