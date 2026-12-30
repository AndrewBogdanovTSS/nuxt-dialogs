# AGENTS.md

The source of truth for anyone, person or agent, who changes this repository.
There is no `CLAUDE.md` on purpose: Claude Code would then stop reading this file.

## Commits and pull requests

- On a work branch, commit each finished step without asking. Push or open a pull request
  only when the owner asks.
- Only the owner starts a release. The steps are in [`docs/releasing.md`](docs/releasing.md).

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

## Before new code

- Name the check first: a test that fails, or a point under "Done when" in the issue. "Works" below means that
  this check passes.
- Look before you write. Search `src/` for the name you would give the function, and for what it would call, such
  as `onUnmount` or `matchMedia`.
- Before you change a function, find everything that calls it. A bug is corrected in the function that has it, not
  around one of the calls.

Then take the first of these that works:

1. **Nothing new.** Neither the issue nor a record asks for it, or something can go away instead.
2. **What `src/core` has.** Call it, or combine two of its functions. An existing function gets a new parameter only
   when two callers need it.
3. **What Vue or the browser has**, such as `<Transition>`, `<dialog>` or `popover`.
4. **The presentation or the app.** Positions, the focus and the keys belong to them (DEC-0007, DEC-0008). That is a
   recipe in `playground/` and not code in `src/`. A runtime dependency is no way out: the package imports only `vue`.
5. **The least code that works.** A new export or option comes last of all. After a release it is a promise.

The least code still has its tests, its types, its page in the playground and its record.

### Where it goes

| What                                                      | Where                                                     |
|-----------------------------------------------------------|-----------------------------------------------------------|
| What an app calls, and the types it names                 | `src/index.ts`                                            |
| Everything behind that, with nothing but `vue`            | `src/core/`                                               |
| What needs Nuxt                                           | `src/nuxt.ts`                                             |
| The tab in Nuxt DevTools                                  | `src/devtools.ts`                                         |
| The rule for ESLint, which imports nothing                | `src/eslint.ts`                                           |
| A test that needs no page: the stack, the server's HTML   | `test/*.test.ts`                                          |
| A test of transitions, focus or layout                    | `test/browser/*.browser.ts`                               |
| A test in a real Nuxt app                                 | `test/nuxt/*.nuxt.ts`, with the app in `test/fixtures/`   |
| A test in an app without Nuxt                             | `test/vue/*.vue-app.ts`, with `test/fixtures/vue/`        |
| A test of the packed file, in apps outside of here        | `test/installed/*.installed.ts`                           |
| A test of the types that an app gets                      | `test/types/`                                             |
| What an example of the documentation leaves out           | `test/examples/around/`                                   |
| A presentation to copy                                    | `playground/base/app/components/`, with its page          |
| What an agent has to know that uses the package           | `skills/vue-hoverboard/SKILL.md`                          |
| A choice that is hard to undo                             | `docs/decisions/`                                         |

### Temporary code

- Code or config that has to go one day says so in a comment next to it: what is wrong with it, and what ends it.
  `# temporary: pnpm takes a version that is not a day old, until 2026-12-28 (issue 3)`
- Without an end it is not temporary. Then it needs a reason, or a record.
- `git grep -n "temporary:"` finds them all. A broken rule of this file is not temporary: correct it.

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
- The steps `browser`, `nuxt`, `vue`, `installed`, `playground` and `playground-reka-ui` need the Chromium of Playwright. Once for each
  machine and each version of Playwright: `pnpm exec playwright install --only-shell chromium`. The step `other-browsers` and
  `test/playground/engines.playground.ts` need `firefox webkit` too. The hook runs neither.
- Do not run lint, types or the whole test suite by hand. The one exception is a single
  test file while you write it: `vp test <file>`.
- Never remove or weaken a step in `evidenceLayer.steps`, raise its time limit or skip a test
  to get to `ok`. Only the owner decides that. The step `steps` turns CI red when a
  branch removes or weakens a step that `main` has, or changes the package script behind it. Only the
  owner merges past it.

## Playground

- A new feature brings its page in `playground/base/` in the same pull request. The page shows the surface, its
  source and what `open()` returned. The step `playground` goes through every page. The step `shown` fails when an
  export, an option or a type of presentation has no page or no documentation.
- A presentation has its section in `docs/presentations.md` too, with its code. When you change the component, change
  the code there: `test/docs.test.ts` compares the two.
- `playground/base/` uses no library for its dialogs. `playground/reka-ui/` is a Nuxt app that has the first one as a
  layer and replaces two components, `BaseDialog.vue` and `AppPopover.vue`. It gets every new page by itself, so a page never names `reka-ui`.
  A page that needs a library stands only there, and its `app.config.ts` has the link for the navigation.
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
