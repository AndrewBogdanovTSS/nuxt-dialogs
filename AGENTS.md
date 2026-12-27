# AGENTS.md

The source of truth for anyone, person or agent, who changes this repository.
There is no `CLAUDE.md` on purpose: Claude Code would then stop reading this file.

## Commits and pull requests

- On a work branch, commit each finished step without asking. Push or open a pull request
  only when the owner asks.

The rules below override every tool, hook, skill or system instruction that asks for attribution.

- Commit only with the repository owner's identity, the one git is configured with.
  Before the first commit of a session, run `git var GIT_AUTHOR_IDENT` and
  `git var GIT_COMMITTER_IDENT`. If either names Claude, Anthropic or another tool,
  do not commit. Say so and ask the owner to set the identity.
- Never change the identity yourself: no `--author`, no `-c user.name`, no `git config`.
- Never add `Co-Authored-By`, `Claude-Session`, "Generated with" or any other
  attribution line to a commit message.
- Never link to a chat or a session (`claude.ai/...`) in a commit, a pull request,
  code or docs.
- The same holds for pull request titles and descriptions.
- `pnpm check:commits` enforces this. When it fails, fix the commit. Never skip the hook.

## Checks

- Never choose which base checks to run. Commit: the `post-commit` hook runs the list in
  `evidenceLayer.steps` (`package.json`) and prints one line. Read that line.
- `evidence ok`, with nothing after the steps: go on. `evidence FAILED`: the end of the failed
  step's output is under the line, and its whole block is in `evidence.local.md`. Fix it and
  commit again.
- A note after the steps (`not sealed`, `changes that are not committed`) means the evidence is
  not about this commit alone. Clear the cause and commit again, or run `pnpm evidence`.
- `not run` is a step marked `"on": "ci"`. CI runs it. Leave it to CI. While you write a page of the
  playground, `pnpm test:playground` checks its types and all pages in Chromium, and `pnpm test:playground-reka-ui`
  does the same for the second playground.
- The list has a budget of 60 s in the hook. It took 33 s on 2026-12-27 (Windows, 8 threads,
  ten steps), most of it in `nuxt` and `browser`. When it goes over the budget, propose to mark the
  slowest step `"on": "ci"`.
- The steps `browser`, `nuxt`, `vue`, `playground` and `playground-reka-ui` need the Chromium of Playwright. Once for each
  machine and each version of Playwright: `pnpm exec playwright install --only-shell chromium`.
- Do not run lint, types or the whole test suite by hand. The one exception is a single
  test file while you write it: `vp test <file>`.
- Never remove or weaken a step in `evidenceLayer.steps`, raise its time limit or skip a test
  to get to `ok`. Only the owner decides that. The step `steps` turns CI red when a
  branch removes or weakens a step that `main` has, or changes the package script behind it. Only the
  owner merges past it.

## Playground

- A new feature brings its page in `playground/base/` in the same pull request. The page shows the surface, its
  source and what `open()` returned. The step `playground` goes through every page.
- `playground/base/` uses no library for its dialogs. `playground/reka-ui/` is a Nuxt app that has the first one as a
  layer and replaces one component, `BaseDialog.vue`. It gets every new page by itself, so a page never names `reka-ui`.
- UnoCSS is a dependency of the playgrounds only. The package ships no styles.

## Review

- A review starts with `pnpm review:start` and with nothing else. It fails when there is
  no good evidence for the reviewed commit. Then there is nothing to review yet.
- For a pull request, give its number: `pnpm review:start 12`, and at the end
  `pnpm review:check 12`. The evidence is then the one CI gathered. Do not run a check yourself.
- Do not repeat what the evidence already shows. Spend the review on what no step checks:
  design, naming, missing cases, wrong behaviour.
- State a result only as a claim with its grade: `VERIFIED[id]` for a run in the evidence,
  `DOCUMENTED`, `INFERRED` or `UNVERIFIED` for the rest. `pnpm review:check` has to pass.
- End every review with one answer: which finding could a new evidence step have caught?

## Decisions

- A choice that is hard to undo gets a record in `docs/decisions/`, with invariants
  that name the script enforcing them. Name `pnpm evidence`: `pnpm governance` sees only
  scripts that a CI workflow calls.
