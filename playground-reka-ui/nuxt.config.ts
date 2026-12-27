/**
 * The playground next to this one, with the same pages and the same presentations. The only thing that is
 * different is what they are made of: `app/components/BaseDialog.vue`, here on `reka-ui`.
 */
export default defineNuxtConfig({
  extends: ['../playground'],
  app: { head: { title: 'vue-hoverboard with reka-ui' } },
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
