/** A layer: a shop that others put their brand on. It is the only one that knows the module. */
export default defineNuxtConfig({
  modules: ['nuxt-dialogs'],
  dialogs: {
    presentations: { adaptive: 'AppAdaptive', modal: 'LazyAppModal' }
  }
})
