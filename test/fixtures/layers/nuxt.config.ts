/** An app made of two layers: the shop, and the brand in `layers/`, which wins over it. */
export default defineNuxtConfig({
  extends: ['vue-hoverboard-fixture-shop'],
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false
})
