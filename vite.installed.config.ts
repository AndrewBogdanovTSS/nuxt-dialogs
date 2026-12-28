import { defineConfig } from 'vite-plus'

// The packed package in two apps outside of this repository, installed as an app would do it.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/installed/**/*.installed.ts'],
    testTimeout: 60_000,
    hookTimeout: 150_000
  }
})
