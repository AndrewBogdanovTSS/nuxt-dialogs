import { defineConfig } from 'vite-plus'

// The tests in an app with Vue Router and without Nuxt: built for the browser and for the server, and opened in Chromium.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/vue/**/*.vue-app.ts'],
    testTimeout: 15_000,
    hookTimeout: 60_000
  }
})
