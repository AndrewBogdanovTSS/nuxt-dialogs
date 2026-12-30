import process from 'node:process'
import { defineConfig } from 'vite-plus'

// The same time zone on every machine. Test workers inherit it.
process.env.TZ = 'UTC'

export default defineConfig({
  // No formatter: the code keeps its hand-kept style.
  check: {
    fmt: false
  },

  lint: {
    plugins: ['oxc', 'typescript', 'unicorn'],
    // Rules outside the list below warn; `pnpm lint` runs with `--deny-warnings`, so they fail too.
    categories: {
      correctness: 'warn'
    },
    env: {
      builtin: true
    },
    // The fixtures and the playgrounds are Nuxt apps: the linter does not know their auto-imports.
    // `.claude/` holds the launcher that `evidence-layer init claude` generates.
    ignorePatterns: ['dist/**', '.claude/**', 'test/fixtures/**', 'playground/**'],
    options: {
      reportUnusedDisableDirectives: 'error',
      typeAware: true,
      // `pnpm typecheck` runs `tsc`. With this on, a type error would fail the lint step as well.
      typeCheck: false
    },
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    rules: {
      'constructor-super': 'error',
      'for-direction': 'error',
      'getter-return': 'error',
      'no-async-promise-executor': 'error',
      'no-case-declarations': 'error',
      'no-class-assign': 'error',
      'no-compare-neg-zero': 'error',
      'no-cond-assign': 'error',
      'no-const-assign': 'error',
      'no-constant-binary-expression': 'error',
      'no-constant-condition': 'error',
      'no-control-regex': 'error',
      'no-debugger': 'error',
      'no-delete-var': 'error',
      'no-dupe-class-members': 'error',
      'no-dupe-else-if': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-empty': 'error',
      'no-empty-character-class': 'error',
      'no-empty-pattern': 'error',
      'no-empty-static-block': 'error',
      'no-ex-assign': 'error',
      'no-extra-boolean-cast': 'error',
      'no-fallthrough': 'error',
      'no-func-assign': 'error',
      'no-global-assign': 'error',
      'no-import-assign': 'error',
      'no-invalid-regexp': 'error',
      'no-irregular-whitespace': 'error',
      'no-loss-of-precision': 'error',
      'no-misleading-character-class': 'error',
      'no-new-native-nonconstructor': 'error',
      'no-nonoctal-decimal-escape': 'error',
      'no-obj-calls': 'error',
      'no-prototype-builtins': 'error',
      'no-redeclare': 'error',
      'no-regex-spaces': 'error',
      'no-self-assign': 'error',
      'no-setter-return': 'error',
      'no-shadow-restricted-names': 'error',
      'no-sparse-arrays': 'error',
      'no-this-before-super': 'error',
      'no-unassigned-vars': 'error',
      'no-undef': 'error',
      'no-unexpected-multiline': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'no-unsafe-negation': 'error',
      'no-unsafe-optional-chaining': 'error',
      'no-unused-labels': 'error',
      'no-unused-private-class-members': 'error',
      'no-unused-vars': 'error',
      'no-useless-assignment': 'error',
      'no-useless-backreference': 'error',
      'no-useless-catch': 'error',
      'no-useless-escape': 'error',
      'no-with': 'error',
      'preserve-caught-error': 'error',
      'require-yield': 'error',
      'use-isnan': 'error',
      'valid-typeof': 'error',
      // Test APIs come from `vite-plus/test`, not from `vitest`.
      'vite-plus/prefer-vite-plus-imports': 'error'
    },
    overrides: [
      {
        // TypeScript reports undefined names itself (TS2304).
        files: ['**/*.ts'],
        rules: { 'no-undef': 'off' }
      },
      {
        // The macros of `<script setup>`, such as `defineProps`
        files: ['**/*.vue'],
        env: { vue: true }
      }
    ]
  },

  // `vp staged`, run by .vite-hooks/pre-commit
  staged: {
    '*.{js,mjs,ts}': 'vp lint --fix --deny-warnings'
  },

  test: {
    environment: 'node',
    include: ['test/**/*.test.ts']
  },

  pack: {
    entry: {
      index: 'src/index.ts',
      nuxt: 'src/nuxt.ts',
      eslint: 'src/eslint.ts'
    },
    format: ['esm'],
    platform: 'neutral',
    target: 'es2022',
    outDir: 'dist',
    deps: {
      neverBundle: ['@nuxt/kit', '@nuxt/schema', 'vue']
    },
    dts: true,
    clean: true,
    hash: false,
    outExtensions: () => ({ js: '.mjs', dts: '.d.mts' }),
    // Both check the packed package, and a problem fails the build.
    publint: { strict: true },
    attw: { profile: 'esm-only', level: 'error' }
  }
})
