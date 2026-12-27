<script setup lang="ts">
import appPopover from '~/components/AppPopover.vue?raw'
import baseDialog from '~/components/BaseDialog.vue?raw'
</script>

<template>
  <main class="mx-auto w-full max-w-4xl min-w-0 p-6 lg:p-10">
    <h1 class="text-3xl font-semibold">
      vue-hoverboard with reka-ui
    </h1>
    <div class="mt-4 max-w-2xl leading-relaxed space-y-4">
      <p>
        The package does not need a library for its dialogs, and it works with the one you have. The pages here are those of the first
        playground. Two components are different, <code>BaseDialog.vue</code> and <code>AppPopover.vue</code>: there they are the element
        <code>&lt;dialog&gt;</code>, and here they are <code>reka-ui</code>.
      </p>
      <p>
        This playground is a Nuxt app over a layer. The first playground is that layer, and it brings the module, the names of the
        presentations and the breakpoints. A component with the same name wins over the one of the layer, and nothing else has to know.
      </p>
    </div>
    <pre
      v-for="code in [baseDialog, appPopover]" :key="code"
      class="mt-8 overflow-x-auto rounded-md border border-slate-200 bg-white p-4 text-sm"
    >{{ code }}</pre>
  </main>
</template>
