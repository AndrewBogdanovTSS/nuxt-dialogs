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
  /* Not on the way from another page: there the place has to be right at once, because the name of an example flies to it */
  :global(html:has(#overview):not(:active-view-transition)) { scroll-behavior: smooth; }
}
</style>
