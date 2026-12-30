/** An agent finds the skill by its first lines. What they may hold is in https://agentskills.io/specification. */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vite-plus/test'

const name = 'vue-hoverboard'
const text = readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const [, head = '', body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? []
const field = (key: string) => new RegExp(`^${key}: (.+)$`, 'm').exec(head)?.[1] ?? ''

it('has the name of its folder, and says when to take it', () => {
  expect(field('name')).toBe(name)
  expect(field('description').length).toBeLessThanOrEqual(1024)
  // A colon with a space would end the text for a reader of YAML
  expect(field('description')).not.toContain(': ')
  for (const word of ['modal', 'panel', 'popover', 'menu', 'tooltip', 'banner']) expect(field('description')).toContain(word)
})

it('is short: an agent reads all of it, and the long parts are in the guides', () => {
  expect(body.split('\n').length).toBeLessThan(200)
})
