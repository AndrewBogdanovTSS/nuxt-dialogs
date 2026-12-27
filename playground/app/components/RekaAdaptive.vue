<template>
  <!-- A sheet at the bottom of a narrow screen, and a modal in the middle of a wide one -->
  <RekaModal class="inset-x-0 bottom-0 max-h-[90dvh] w-full rounded-t-2xl [--surface-from:0_100%] lg:inset-0 lg:m-auto lg:h-fit lg:w-140 lg:rounded-2xl lg:[--surface-from:0_1rem]">
    <slot />
  </RekaModal>
</template>
