import { createWebHistory } from 'vue-router'
import { createShop } from './app'

const { app, router } = createShop(createWebHistory())
await router.isReady()
app.mount('#app')
document.documentElement.dataset.ready = ''
