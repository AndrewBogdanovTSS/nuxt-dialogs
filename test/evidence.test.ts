import { describe, expect, it } from 'vite-plus/test'
import { evidenceProblems, weakenings, withScripts } from '../scripts/evidence.ts'
import type { Step } from '../scripts/evidence.ts'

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

describe('weakenings', () => {
  const unit: Step = { name: 'unit', kind: 'tests', command: 'pnpm test:unit', timeoutMs: 60_000, why: 'The tests.' }

  it.each<[string, Step[]]>([
    ['the same list', [unit]],
    ['a new step', [unit, { name: 'lint', command: 'pnpm lint' }]],
    ['a lower time limit', [{ ...unit, timeoutMs: 30_000 }]],
    ['another reason', [{ ...unit, why: 'Because.' }]]
  ])('accepts %s', (_, after) => {
    expect(weakenings([unit], after)).toEqual([])
  })

  it.each<[string, Step[], string]>([
    ['a removed step', [], 'the step `unit` is gone'],
    ['a renamed step', [{ ...unit, name: 'tests' }], 'the step `unit` is gone'],
    ['another command', [{ ...unit, command: 'true' }], 'the step `unit` has another `command`'],
    ['a skipped step', [{ ...unit, skipReason: 'slow' }], 'the step `unit` has another `skipReason`'],
    ['a higher time limit', [{ ...unit, timeoutMs: 60_001 }], 'the step `unit` has a higher time limit'],
    ['no time limit', [{ ...unit, timeoutMs: undefined }], 'the step `unit` has a higher time limit'],
    ['a step left to CI', [{ ...unit, on: 'ci' }], 'the hook no longer runs the step `unit`']
  ])('refuses %s', (_, after, problem) => {
    expect(weakenings([unit], after)).toEqual([problem])
  })

  it('accepts a step that moves from CI into the hook', () => {
    expect(weakenings([{ ...unit, on: 'ci' }], [unit])).toEqual([])
  })
})

describe('withScripts', () => {
  const lint: Step = { name: 'lint', command: 'pnpm lint' }
  const scripts = { lint: 'vp lint --deny-warnings', build: 'vp pack' }
  const compare = (after: Record<string, string>, step = lint, before: Record<string, string> = scripts) =>
    weakenings(withScripts([step], before), withScripts([step], after))

  it('lets `weakenings` see another script behind a step', () => {
    expect(compare({ ...scripts, lint: 'vp lint' })).toEqual(['the step `lint` has another `script`'])
  })

  it('lets it see a script that is gone', () => {
    expect(compare({ build: 'vp pack' })).toEqual(['the step `lint` has another `script`'])
  })

  it('leaves out the scripts that the step does not run', () => {
    expect(compare({ ...scripts, build: 'true', docs: 'true' })).toEqual([])
  })

  it.each(['pnpm run lint', 'pnpm --silent lint', 'pnpm build && pnpm lint'])('reads the command `%s`', (command) => {
    expect(compare({ ...scripts, lint: 'vp lint' }, { name: 'lint', command })).toHaveLength(1)
  })

  it('follows a script that runs another one, also in a circle', () => {
    const nested = { lint: 'pnpm lint:code', 'lint:code': 'vp lint --deny-warnings && pnpm lint' }
    expect(compare({ ...nested, 'lint:code': 'pnpm lint' }, lint, nested)).toHaveLength(1)
  })
})
