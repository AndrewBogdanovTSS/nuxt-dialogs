<script setup lang="ts">
import surfaces from '../../surfaces?raw&highlight'
import source from './names.vue?raw&highlight'

// As a server could send them: it knows the names, and nothing of the components
const messages = [
  { text: 'Our sizes have changed', opens: 'sizeGuide' as const },
  { text: 'We deliver to all of Vienna now', opens: 'deliveryHelp' as const }
]
const { open } = useSurfaces()
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="Names" :result :sources="{ 'names.vue': source, 'app/surfaces.ts': surfaces }">
    <p>
      What <code>app/surfaces.ts</code> exports has a name. Any part of the app opens it by that name, without its component: a message of
      a server, a plugin, or a layer that does not know this app. The name has the types of the component, and the hooks hear it.
    </p>
    <button class="button-main" @click="show(open('colors', { colors: ['Red', 'Green'] }))">
      Choose a color
    </button>
    <p>Messages that name what they open:</p>
    <ul class="space-y-3">
      <li v-for="{ text, opens } in messages" :key="opens" class="flex flex-wrap items-center gap-3">
        <button class="button" @click="show(open(opens))">
          {{ text }}
        </button>
        <code>{{ opens }}</code>
      </li>
    </ul>
    <p>
      In a Nuxt app each name is an auto-import too. This page imports nothing and has <code>colors.open()</code>, <code>close()</code> and
      <code>isOpen</code>. When a layer and the app have the same name, that is the surface of the app.
    </p>
    <button class="button" @click="show(colors.open({ colors: ['Black', 'White'] }))">
      {{ colors.isOpen ? 'It is open' : 'Choose without the name' }}
    </button>
  </ExamplePage>
</template>
