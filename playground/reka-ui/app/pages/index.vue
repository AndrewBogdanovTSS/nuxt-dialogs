<script setup lang="ts">
import appPopover from '~/components/AppPopover.vue?raw&highlight'
import baseDialog from '~/components/BaseDialog.vue?raw&highlight'
</script>

<template>
  <ChapterReader>
    <PageHero kicker="The same pages on another library">
      <template #title>
        vue-hoverboard<br><span class="text-primary">with reka-ui</span>
      </template>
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
    </PageHero>
    <ExampleChapters />
    <div class="column">
      <pre v-for="code in [baseDialog, appPopover]" :key="code" class="code-block mt-8" v-html="code" />
    </div>
  </ChapterReader>
</template>
