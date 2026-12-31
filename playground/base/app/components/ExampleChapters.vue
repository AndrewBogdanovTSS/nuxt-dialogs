<script setup lang="ts">
/** The chapters of the first page, with a card for each example. */
const { chapters } = useChapters()
const { styleOf } = useGrowing()
</script>

<template>
  <section v-for="{ id, name, title, intro, pages } in chapters" :id :key="id" class="chapter column">
    <ChapterHead :kicker="name">
      {{ title }}
    </ChapterHead>
    <p v-reveal class="max-w-184 text-[clamp(1rem,2.2vw,1.2rem)] text-dim leading-relaxed">
      {{ intro }}
    </p>

    <nav :aria-label="name">
      <!-- The last row shares its width, however many there are -->
      <ul class="flex flex-wrap gap-3">
        <li v-for="({ to, title: page, text }, count) in pages" :key="to" v-reveal class="flex grow shrink-0 basis-60" :style="{ '--i': count % 4 }">
          <div class="tile">
            <NuxtLink :to class="text-strong font-semibold">
              <span class="inline-block" :style="styleOf(to)">{{ page }}</span>
            </NuxtLink>
            <p class="mt-1 text-[15px] text-dim leading-normal">
              {{ text }}
            </p>
          </div>
        </li>
      </ul>
    </nav>
  </section>
</template>

<style scoped>
.chapter { display: flex; flex-direction: column; gap: 20px; padding-top: clamp(64px, 11vw, 140px); scroll-margin-top: var(--top); }
/* The page ends soon after it. On a high screen it would not get up to where `ChapterReader.vue` looks, and the header would not name it. */
.chapter:last-of-type { min-height: calc(62dvh - 140px); }

.tile {
  position: relative; width: 100%; padding: 18px; border: 1px solid var(--line); border-radius: 12px; background: var(--muted);
  transition: transform 350ms var(--ease), border-color 350ms var(--ease), box-shadow 350ms var(--ease);
}
.tile:is(:hover, :focus-within) {
  transform: translateY(-3px); border-color: color-mix(in srgb, var(--glow) 34%, var(--line));
  box-shadow: 0 0 32px color-mix(in srgb, var(--glow) 20%, transparent);
}
/* The link covers all of it, and its name stays short for a screen reader */
.tile a::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
.tile a:focus-visible { outline: none; }
.tile:has(a:focus-visible) { outline: 2px solid var(--primary); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .tile { transition: none; }
}
</style>
