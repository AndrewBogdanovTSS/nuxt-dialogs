---
id: DEC-0011
status: accepted
date: 2026-12-30
supersedes: null
invariants:
  - The rule reports the result of `open()` as a condition, also from a variable and in `then`; enforced by `pnpm evidence`.
  - The entry `vue-hoverboard/eslint` imports nothing; enforced by `pnpm evidence`.
review_by: 2027-12-30
enforce_owner: Andrii Bohdanov
---

# DEC-0011: The rule for ESLint is an entry of this package

## Context

`if (await surface.open())` is always true, because the result is an object (DEC-0002). TypeScript does not object, and a refusal
then counts as a consent. An app that comes from a function with a bare answer has many such conditions, and each one was right
before. A lint rule can find them.

The package imports only `vue`, and it brings no dependency along. So the question is where a rule can live.

## Decision

`vue-hoverboard/eslint` is an entry of this package. It is a plugin for ESLint with one rule, `no-result-as-condition`.

- A rule is an object with functions, so the entry imports nothing, not even types. An app that does not use it does not load it.
- The rule reads the code and no types. Type-aware rules are slow, and many apps do not have them.
- It knows a surface from `defineSurface()` in the same file, from an import of a file `surfaces` or of `#imports`, and from
  `useSurfaces()`. These are the ways of DEC-0009.
- A name without a declaration counts as a surface too. In a Nuxt app that is an auto-import. The names of the browser that have
  an `open()` do not count, such as `caches` and `window`.
- Everything else that has an `open()` passes. Many libraries have a function of that name, and a dialog with a bare answer can
  live beside a surface for a long time.
- The rule changes no code. What an app does with a refusal is for a person to say.

### What else was possible

**A package `eslint-plugin-vue-hoverboard`.** ESLint knows such names, but it would need its own versions, its own trust on npm and its
own release for one rule. The rule and `open()` belong to one version.

**Every `await` of an `open()`.** That would find surfaces from any file, and would report each dialog of another library too.

**The types of TypeScript.** They know the result wherever the surface comes from. The parser of ESLint for TypeScript has to load the
whole app for that. When an app needs it, the rule can use the types where they are there.

**A bare answer from `open()`.** DEC-0002 has the reasons against it.

## Consequences

- The rule does not see a surface that comes from a file with another name, or from a function of the app around `defineSurface()`.
- An auto-import with an `open()` of its own, which gives a bare answer, gets a report that is wrong. A comment turns it off there.
- It does not look into a `<template>`. A condition with `await` is rare there.
- The name of the entry and of the rule are a promise from the next release on.
- `test/eslint.test.ts` runs the rule in ESLint, with the parsers for `.vue` files and for TypeScript. They are in the package
  `test/fixtures/eslint`, because that parser does not run on TypeScript 7.
