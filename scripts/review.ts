/**
 * The way into a review and out of it.
 *
 *   pnpm review:start [<pull request>]   writes the review from good evidence, or refuses
 *   pnpm review:check [<pull request>]   holds the finished review to that evidence
 *
 * Without a pull request the evidence is this checkout's sealed run for HEAD, and the review is
 * `review.md`, which the runtime gate checks too. With one, it is what the CI job `evidence`
 * uploaded. That review has a name of its own: the gate knows only local runs and would refuse
 * every block CI gathered.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { evidenceProblems, git, listedSteps, localEvidence } from './evidence.ts'

/** The systems of the CI job `evidence`. The review cites the first one. */
const CI_SYSTEMS = ['ubuntu-latest', 'windows-latest']
const TO_FILL = '<!-- Write here:'

const refuse = (reason: string): never => {
  console.error(`No review: ${reason}`)
  process.exit(1)
}

const gh = (...args: string[]): string => {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  }
  catch (error) {
    return refuse(`\`gh ${args.slice(0, 2).join(' ')}\` failed. ${(error as { stderr?: string }).stderr?.trim() ?? ''}`)
  }
}

const reviewFile = (pr?: string) => pr ? `review.pr-${pr}.local.md` : 'review.md'
const bundleFile = (pr: string) => `evidence.pr-${pr}.local.md`

/** A `## <title>` section of a bundle, without its heading. */
const section = (bundle: string, title: string): string => {
  const start = bundle.indexOf(`\n## ${title}\n`)
  if (start < 0) return refuse(`the evidence has no section "${title}"`)
  const body = bundle.slice(start + title.length + 5)
  // The next heading of the bundle itself, not one that a step printed inside a block
  let fence = ''
  const lines: string[] = []
  for (const line of body.split('\n')) {
    const mark = /^(`{3,})/.exec(line)?.[1]
    if (mark && !fence) fence = mark
    else if (fence && line.trim() === fence) fence = ''
    else if (!fence && line.startsWith('## ')) break
    lines.push(line)
  }
  return lines.join('\n').trim()
}

const reviewText = (bundle: string, subject: string): string => `# Review of ${subject}

${section(bundle, 'Suggested access receipt')}

${section(bundle, 'Suggested sample integrity')}

## Findings

${TO_FILL} what no step checks - design, naming, missing cases, wrong behaviour. Or that there is nothing. -->

## What the evidence backs

${section(bundle, 'Suggested claims')}

## Which finding could a new evidence step have caught?

${TO_FILL} one answer. -->
`

/** The good evidence that CI gathered for the pull request's head. Leaves the cited bundle in the checkout. */
const ciEvidence = (pr: string, head: string): string => {
  const view = JSON.parse(gh('pr', 'view', pr, '--json', 'headRefOid')) as { headRefOid: string }
  if (view.headRefOid !== head) {
    refuse(`HEAD is ${head.slice(0, 7)}, the pull request is at ${view.headRefOid.slice(0, 7)}. Run: gh pr checkout ${pr}`)
  }

  const [run] = JSON.parse(gh(
    'run', 'list', '--workflow', 'ci.yml', '--event', 'pull_request', '--commit', head,
    '--limit', '1', '--json', 'databaseId,status,conclusion,url'
  )) as { databaseId: number, status: string, conclusion: string, url: string }[]
  if (!run) return refuse(`CI has not run for ${head.slice(0, 7)} yet`)
  if (run.status !== 'completed') refuse(`CI is still running for ${head.slice(0, 7)}: ${run.url}`)
  if (run.conclusion !== 'success') refuse(`CI ended with "${run.conclusion}" for ${head.slice(0, 7)}: ${run.url}`)

  const steps = listedSteps(head)
  const dir = mkdtempSync(join(tmpdir(), 'vue-hoverboard-evidence-'))
  try {
    const bundles = CI_SYSTEMS.map((system) => {
      gh('run', 'download', String(run.databaseId), '--name', `evidence-${system}`, '--dir', join(dir, system))
      const bundle = readFileSync(join(dir, system, 'evidence.local.md'), 'utf8')
      const problems = evidenceProblems(bundle, head, steps)
      if (problems.length > 0) refuse(`the evidence from ${system} is not good: ${problems.join('; ')}`)
      return bundle
    })
    const [cited = ''] = bundles
    writeFileSync(bundleFile(pr), cited)
    return cited
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const start = (pr?: string): void => {
  const file = reviewFile(pr)
  if (existsSync(file)) refuse(`${file} is already there. Finish that review, or delete the file`)

  const head = git('rev-parse', 'HEAD')
  if (git('status', '--porcelain') !== '') refuse('there are changes that are not committed')

  let bundle: string
  if (pr) bundle = ciEvidence(pr, head)
  else {
    const local = localEvidence(head)
    if (local.problems.length > 0) {
      refuse(local.bundle === undefined
        ? `there is no evidence for ${head.slice(0, 7)}. \`pnpm evidence\` gathers it`
        : `the evidence for ${head.slice(0, 7)} is not good: ${local.problems.join('; ')}`)
    }
    bundle = local.bundle ?? ''
  }

  writeFileSync(file, reviewText(bundle.replaceAll('\r\n', '\n'), pr ? `pull request ${pr}` : head.slice(0, 7)))
  console.log(`${file} is ready: the receipt and the claims are in it. Add the findings, then run: pnpm review:check${pr ? ` ${pr}` : ''}`)
}

interface Report {
  summary: string
  findings: { level: string, claim: string, detail: string, file?: string, line?: number, fix?: string }[]
}

/** Runs one check of evidence-layer and prints what did not pass, in as few lines as that takes. */
const passes = (command: string, ...args: string[]): boolean => {
  const cli = fileURLToPath(new URL('./bin/evidence-layer.mjs', import.meta.resolve('evidence-layer')))
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, command, ...args, '--format', 'json'], { encoding: 'utf8' })
  if (!stdout.startsWith('{')) {
    console.error(`${command}: ${stderr.trim() || stdout.trim()}`)
    return false
  }

  const { summary, findings } = JSON.parse(stdout) as Report
  console.log(`${command}: ${summary}`)
  for (const { level, claim, detail, file, line, fix } of findings) {
    if (level === 'pass') continue
    console.log(`  ${level}${line ? ` ${file}:${line}` : ''} ${claim}\n    ${detail}${fix ? `\n    fix: ${fix}` : ''}`)
  }
  return status === 0
}

const check = (pr?: string): void => {
  const file = reviewFile(pr)
  if (!existsSync(file)) refuse(`there is no ${file}. Start with: pnpm review:start${pr ? ` ${pr}` : ''}`)

  const expected = pr ? ['--sha', git('rev-parse', 'HEAD')] : []
  const results = [
    // Strict: a result stated as prose, outside a claim, fails too
    passes('claims', file, '--strict', ...(pr ? ['--bundle', bundleFile(pr), ...expected] : ['--seal'])),
    passes('receipt', file, ...expected)
  ]
  if (readFileSync(file, 'utf8').includes(TO_FILL)) {
    console.error(`${file} still has a part to fill in: "${TO_FILL} ..."`)
    results.push(false)
  }
  if (!results.every(Boolean)) process.exitCode = 1
}

const [command, pr, ...rest] = process.argv.slice(2)
const known = rest.length === 0 && (pr === undefined || /^\d+$/.test(pr))
if (known && command === 'start') start(pr)
else if (known && command === 'check') check(pr)
else {
  console.error('Usage: pnpm review:start [<pull request number>], pnpm review:check [<pull request number>]')
  process.exitCode = 2
}
