<script setup lang="ts">
/** The first page. It tells the header which of its chapters somebody is reading. */
const { reading } = useChapters()
const main = useTemplateRef('main')

onMounted(() => {
  const all = [...main.value?.querySelectorAll('section[id]') ?? []]
  const inside = new Set<Element>()
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) inside.add(target)
      else inside.delete(target)
    }
    // Where two chapters meet, both are inside. The browser tells only what has changed, so the one that stays says nothing.
    const chapter = all.findLast((one) => inside.has(one))
    if (chapter) reading.value = chapter.id
  }, { rootMargin: '-35% 0px -60% 0px' })
  for (const chapter of all) observer.observe(chapter)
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
