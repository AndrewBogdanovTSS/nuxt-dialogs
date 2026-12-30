<script setup lang="ts">
/** The chapters of the first page, with a card for each example. The two strategies are a choice, so they stand in rows. */
const { chapters } = useChapters()
</script>

<template>
  <section v-for="({ id, name, title, intro, pages }, index) in chapters" :id :key="id" class="chapter column">
    <ChapterHead :number="index" :kicker="name">
      {{ title }}
    </ChapterHead>
    <p v-reveal class="max-w-184 text-[clamp(1rem,2.2vw,1.2rem)] text-dim leading-relaxed">
      {{ intro }}
    </p>

    <nav :aria-label="name">
      <ul v-if="id === 'strategies'" class="border-t border-line">
        <li v-for="({ to, title: page, text }, count) in pages" :key="to" v-reveal class="row">
          <span class="count" aria-hidden="true">{{ count + 1 }}</span>
          <div>
            <NuxtLink :to class="text-[clamp(1.1rem,3vw,1.6rem)] text-strong font-semibold leading-tight">
              {{ page }}
            </NuxtLink>
            <p class="mt-1.5 text-dim">
              {{ text }}
            </p>
          </div>
          <PageIcon name="arrow" class="arrow" />
        </li>
      </ul>

      <!-- The last row shares its width, however many there are -->
      <ul v-else class="flex flex-wrap gap-3">
        <li v-for="({ to, title: page, text }, count) in pages" :key="to" v-reveal class="flex grow shrink-0 basis-60" :style="{ '--i': count % 4 }">
          <div class="tile">
            <NuxtLink :to class="text-strong font-semibold">
              {{ page }}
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

/* The link covers all of it, and its name stays short for a screen reader */
.row, .tile { position: relative; }
:is(.row, .tile) a::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
:is(.row, .tile) a:focus-visible { outline: none; }
:is(.row, .tile):has(a:focus-visible) { outline: 2px solid var(--primary); outline-offset: 2px; }

.row {
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 4px clamp(20px, 6vw, 80px);
  padding: clamp(18px, 3vw, 34px) 0; border-bottom: 1px solid var(--line);
}
.count { font-size: clamp(3rem, 10vw, 6.6rem); font-weight: 600; line-height: 0.95; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; color: var(--primary); }
.arrow { font-size: 1.5rem; color: var(--dim); transition: translate 350ms var(--ease), color 350ms var(--ease); }
.row:hover .arrow { translate: 6px 0; color: var(--primary); }

.tile {
  width: 100%; overflow: hidden; padding: 18px; border: 1px solid var(--line); border-radius: 12px; background: var(--muted);
  transition: transform 350ms var(--ease), border-color 350ms var(--ease);
}
.tile::before {
  content: ''; position: absolute; left: 0; top: 0; width: 100%; height: 2px; background: var(--glow);
  transform: scaleX(0.12); transform-origin: left; transition: transform 600ms var(--ease);
}
.tile:is(:hover, :focus-within) { transform: translateY(-3px); border-color: color-mix(in srgb, var(--glow) 45%, var(--line)); }
.tile:is(:hover, :focus-within)::before { transform: none; }
@media (prefers-reduced-motion: reduce) {
  .tile, .tile::before, .arrow { transition: none; }
}
</style>
