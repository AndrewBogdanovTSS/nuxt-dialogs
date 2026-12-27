import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  // Only for this repository: the package is a link here, and would bring the Vue it is developed with
  resolve: { dedupe: ['vue'] }
})
