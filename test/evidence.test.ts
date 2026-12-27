import { describe, expect, it } from 'vite-plus/test'
import { evidenceProblems } from '../scripts/evidence.ts'

const sha = 'a'.repeat(40)
const steps = [{ name: 'lint', command: 'pnpm lint' }, { name: 'unit', command: 'pnpm test:unit' }]

const block = (id: string, command: string, exit = '0', output = '') =>
  `\`\`\`artifact:${id}@aaaaaaa\n$ ${command}\n${output}\nexit: ${exit}\n\`\`\`\n`

const bundle = ({ tree = '', unit = block('tests-000002', 'pnpm test:unit') } = {}) => [
  '# Evidence bundle', '', `- Head: \`${sha}\``, '',
  block('tree-000000', 'git status --porcelain=v1 --untracked-files=all', '0', tree),
  block('lint-000001', 'pnpm lint'),
  unit
].join('\n')

describe('evidenceProblems', () => {
  it('accepts a bundle where every listed step passed', () => {
    expect(evidenceProblems(bundle(), sha, steps)).toEqual([])
  })

  it('refuses a bundle of another commit', () => {
    expect(evidenceProblems(bundle(), 'b'.repeat(40), steps)).toEqual(['it is about aaaaaaa, not bbbbbbb'])
  })

  it.each([
    ['failed', { unit: block('tests-000002', 'pnpm test:unit', '1') }, 'the step `unit` failed'],
    ['stopped', { unit: block('tests-000002', 'pnpm test:unit', '124 (timeout)') }, 'the step `unit` failed'],
    ['missing', { unit: '' }, 'the step `unit` did not run'],
    ['uncommitted', { tree: ' M src/module.ts' }, 'it was gathered with changes that are not committed']
  ])('refuses a bundle with a %s part', (_, parts, problem) => {
    expect(evidenceProblems(bundle(parts), sha, steps)).toEqual([problem])
  })
})
