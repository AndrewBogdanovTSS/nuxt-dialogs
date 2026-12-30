<template>
  <!-- Always in the page: a screen reader reads out what comes into a region that it knows already -->
  <div role="log" aria-live="polite" aria-label="Messages" class="pointer-events-none fixed bottom-4 right-4 z-100 max-w-[calc(100vw-2rem)] w-88 flex flex-col gap-2">
    <SurfaceHost :surface="toast" />
  </div>
</template>
