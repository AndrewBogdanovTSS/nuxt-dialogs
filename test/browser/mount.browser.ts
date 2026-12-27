import { createApp, defineComponent, h, inject } from 'vue'
import { afterEach, expect, it, vi } from 'vite-plus/test'
import { createHoverboard, defineSurface, mountSurfaces } from '../../src/runtime'

const root = document.createElement('div')
const until = (check: () => void) => vi.waitFor(check, { interval: 10, timeout: 3000 })

afterEach(() => root.remove())

const Greeting = defineComponent({ setup: () => () => h('section', { class: 'greeting' }, inject('greeting', 'nothing')) })
const found = () => document.querySelector('body > .greeting')

it('shows the surfaces of an app that has no host, right in the body', async () => {
  document.body.append(root)
  const app = createApp({ render: () => h('main') }).use(createHoverboard())
  app.provide('greeting', 'hello')
  app.mount(root)
  const greeting = defineSurface(Greeting)
  void greeting.open()
  mountSurfaces(app)
  await until(() => expect(found()?.textContent).toBe('hello'))
  greeting.close()
  await until(() => expect(found()).toBeNull())

  const result = greeting.open()
  await until(() => expect(found()).not.toBeNull())
  app.unmount()
  expect(await result).toEqual({ status: 'dismissed', reason: 'unmounted' })
  expect(found()).toBeNull()
})
