/**
 * The playground next to this one, with the same pages and the same presentations. The only thing that is
 * different is what two of them are made of: `BaseDialog.vue` and `AppPopover.vue`, here on `reka-ui`.
 */
export default defineNuxtConfig({
  extends: ['../base'],
  app: { head: { title: 'vue-hoverboard with reka-ui' } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
