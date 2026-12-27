/**
 * Fails when this branch takes a step out of `evidenceLayer.steps`, or changes one or the package
 * script behind it in a way that can weaken it. The step is marked `ci`, so that the hooks let such a
 * commit out and the owner decides on the pull request.
 */
import process from 'node:process'
import { git, listedSteps, weakenings } from './evidence.ts'

// The commit the branch left main at. A step that main got since then is not missing here.
const base = git('merge-base', 'origin/main', 'HEAD')
const steps = listedSteps(base)
const problems = weakenings(steps, listedSteps('HEAD'))

for (const problem of problems) console.error(`Compared with ${base.slice(0, 7)}, ${problem}`)
console.log(`${steps.length} step(s) of ${base.slice(0, 7)} compared, ${problems.length} problem(s)`)
if (problems.length > 0) {
  console.error('Only the owner decides that. See "Checks" in AGENTS.md.')
  process.exitCode = 1
}
