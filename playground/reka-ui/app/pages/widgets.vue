<script setup lang="ts">
import { LazyGiftForm } from '#components'
import appModal from '~/components/AppModalWithWidgets.vue?raw&highlight'
import baseDialog from '~/components/BaseDialogWithWidgets.vue?raw&highlight'
import theirChat from '~/their-chat.ts?raw&highlight'
import { toggleTheirChat } from '~/their-chat'
import source from './widgets.vue?raw&highlight'

const presentationProps = { title: 'Wrap it as a gift' }
const dialog = defineSurface(LazyGiftForm, { presentation: 'modalWithWidgets', presentationProps })
const { result, show } = useResult()
</script>

<template>
  <ExamplePage
    title="A widget above a window" :result
    :facts="{
      Element: '<div>, held by focus-trap',
      Role: 'dialog',
      Focus: 'Goes to the first field, stays in the window and in the chat, and returns to the button',
      Keys: 'Tab goes from the last button of the window into the chat. Escape dismisses the window, but not from the chat'
    }"
    :sources="{ 'widgets.vue': source, 'AppModalWithWidgets.vue': appModal, 'BaseDialogWithWidgets.vue': baseDialog, 'their-chat.ts': theirChat }"
  >
    <p>
      Cookie banners, chats and address suggestions come from somebody else, who puts them into <code>body</code>. A modal of the
      browser makes them inert, and for most libraries a click there is a click outside of the window. This window knows them: they
      stay usable, and only a click on the backdrop closes it.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="show(dialog.open())">
        Wrap it as a gift
      </button>
      <button class="button" @click="toggleTheirChat">
        Show or hide the chat
      </button>
    </div>
  </ExamplePage>
</template>
