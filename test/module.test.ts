import { describe, expect, it } from 'vite-plus/test'
import module from '../src/module'

describe('module', () => {
  it('reads its options from `surfaces` and asks for Nuxt 4', async () => {
    expect(await module.getMeta?.()).toMatchObject({
      name: 'vue-hoverboard',
      configKey: 'hoverboard',
      compatibility: { nuxt: '>=4.0.0' }
    })
  })
})
