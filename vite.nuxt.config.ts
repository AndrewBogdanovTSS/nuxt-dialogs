import { defineConfig } from 'vite-plus'

// The tests that need a real Nuxt app: each file builds a fixture and opens it in Chromium.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/nuxt/**/*.nuxt.ts'],
    testTimeout: 15_000,
    hookTimeout: 120_000
  }
})
