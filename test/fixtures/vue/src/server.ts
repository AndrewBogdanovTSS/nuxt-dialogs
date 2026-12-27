import { createMemoryHistory } from 'vue-router'
import { renderToString } from 'vue/server-renderer'
import { createShop } from './app'

export const render = async (address: string) => {
  const { app, router } = createShop(createMemoryHistory())
  await router.push(address)
  return renderToString(app)
}
