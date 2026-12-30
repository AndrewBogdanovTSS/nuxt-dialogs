<script setup lang="ts">
type Position = 'left' | 'right' | 'bottom'
type Size = 'sm' | 'md' | 'lg'
/** The same at every width, or another one from the breakpoint `lg` on. */
type ByWidth<Name extends string> = Name | { base: Name, lg: Name }

const { position = 'right', size = 'md' } = defineProps<{
  /** The heading, and the name of the dialog for a screen reader. */
  title?: string
  /** The side of the screen that it stands at. */
  position?: ByWidth<Position>
  /** How wide it is at a side, and how high it can get at the bottom. */
  size?: ByWidth<Size>
}>()
const { dismiss } = useSurfaceContext()

// Whole classes, because UnoCSS looks for them in the text of this file. The CSS knows the width, and nothing here does.
const POSITIONS = {
  base: {
    left: 'inset-y-0 left-0 right-auto h-dvh max-h-none max-w-[var(--width)] [--surface-from:-100%_0]',
    right: 'inset-y-0 left-auto right-0 h-dvh max-h-none max-w-[var(--width)] [--surface-from:100%_0]',
    bottom: 'inset-x-0 bottom-0 top-auto h-auto max-h-[var(--height)] max-w-none rounded-t-lg [--surface-from:0_100%]'
  },
  lg: {
    left: 'lg:inset-y-0 lg:left-0 lg:right-auto lg:h-dvh lg:max-h-none lg:max-w-[var(--width)] lg:rounded-none lg:[--surface-from:-100%_0]',
    right: 'lg:inset-y-0 lg:left-auto lg:right-0 lg:h-dvh lg:max-h-none lg:max-w-[var(--width)] lg:rounded-none lg:[--surface-from:100%_0]',
    bottom: 'lg:inset-x-0 lg:bottom-0 lg:top-auto lg:h-auto lg:max-h-[var(--height)] lg:max-w-none lg:rounded-t-lg lg:[--surface-from:0_100%]'
  }
}
const SIZES = {
  base: {
    sm: '[--height:50dvh] [--width:18rem]',
    md: '[--height:90dvh] [--width:22.5rem]',
    lg: '[--height:100dvh] [--width:32rem]'
  },
  lg: {
    sm: 'lg:[--height:50dvh] lg:[--width:18rem]',
    md: 'lg:[--height:90dvh] lg:[--width:22.5rem]',
    lg: 'lg:[--height:100dvh] lg:[--width:32rem]'
  }
}
const classesOf = <Name extends string>(names: ByWidth<Name>, { base, lg }: Record<'base' | 'lg', Record<Name, string>>) =>
  typeof names === 'string' ? base[names] : [base[names.base], lg[names.lg]]
</script>

<template>
  <BaseDialog :title class="m-0 w-full" :class="[classesOf(position, POSITIONS), classesOf(size, SIZES)]">
    <!-- The dialog itself scrolls: the browser would give the focus to an element inside that does -->
    <div class="grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[3.5rem_1fr] min-h-full">
      <h2 class="sticky top-0 z-1 col-span-2 col-start-1 row-span-2 row-start-1 h-14 truncate border-b border-neutral-200 bg-white pl-6 pr-14 text-xl font-semibold leading-14 dark:border-neutral-800 dark:bg-neutral-900">
        {{ title }}
      </h2>
      <!-- A `<footer>` in the content stays at the bottom. It is still a part of its form there, so its button can send it. -->
      <div class="col-span-2 col-start-1 row-start-2 [&_footer]:sticky [&_footer]:bottom-0 [&_footer]:border-t [&_footer]:border-neutral-200 [&_footer]:bg-white dark:[&_footer]:border-neutral-800 dark:[&_footer]:bg-neutral-900">
        <slot />
      </div>
      <!-- The last one in the HTML, so that the focus starts in the content -->
      <button type="button" aria-label="Close" class="sticky top-2 z-1 col-start-2 row-span-2 row-start-1 mr-3 mt-2 size-10 cursor-pointer rounded-md text-2xl leading-none hover:bg-neutral-100 dark:hover:bg-neutral-800" @click="dismiss">
        &times;
      </button>
    </div>
  </BaseDialog>
</template>
