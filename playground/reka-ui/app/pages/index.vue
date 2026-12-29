<script setup lang="ts">
import appPopover from '~/components/AppPopover.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
</script>

<template>
  <main class="min-w-0 py-8 lg:py-12">
    <h1 class="text-[clamp(36px,6vw,60px)] font-medium leading-[1.1] tracking-[-0.02em]">
      vue-hoverboard<br><span class="text-primary">with reka-ui</span>
    </h1>
    <div class="mt-6 max-w-[65ch] text-dim leading-relaxed space-y-4">
      <p>
        The package does not need a library for its dialogs, and it works with the one you have. The pages here are those of the first
        playground. Two components are different, <code>BaseDialog.vue</code> and <code>AppPopover.vue</code>: there they are the element
        <code>&lt;dialog&gt;</code>, and here they are <code>reka-ui</code>.
      </p>
      <p>
        This playground is a Nuxt app over a layer. The first playground is that layer, and it brings the module, the names of the
        presentations and the breakpoints. A component with the same name wins over the one of the layer, and nothing else has to know.
      </p>
      <p>
        One page is only here: <NuxtLink to="/widgets" class="link">a widget of somebody else above a window</NuxtLink>, such as a chat or a
        cookie banner. Its modal is on <code>focus-trap</code>, because the element <code>&lt;dialog&gt;</code> makes such a widget inert.
      </p>
    </div>
    <pre v-for="code in [baseDialog, appPopover]" :key="code" class="code-block mt-8" v-html="code" />
  </main>
</template>
