# Releasing

The workflow [`release`](../.github/workflows/release.yml) packs a commit of `main` and stages it on npm. It runs only when
somebody starts it, there is no token to steal, and nothing is public before a person approves it.

It refuses a commit when one of these is wrong. You can ask the same question before, with `node scripts/check-release.ts`:

- The commit is on `main`, and CI has run there for it.
- The evidence of both systems is good: no step has failed, and none is missing.
- The version is not `0.0.0`, and npm does not have it yet.

## Each version

1. Open a pull request that sets `version` in `package.json`, and merge it.
2. Wait for CI on `main`.
3. Start the workflow `release` on `main`.
4. Look at the version under "Staged Packages" on npmjs.com, or with `npm stage list vue-hoverboard`. Approve it there, or with
   `npm stage approve <id>`. Both ask for your second factor.
5. Make the tag and the release on GitHub: `gh release create v<version> --target <commit> --generate-notes`.

npm adds the provenance by itself, because the file comes from this workflow of a public repository.

## The first version

npm can trust a workflow only for a package that exists, so the first version goes there by hand. It has no provenance.

1. Do the first two steps from above. The README says that there is no release yet: take that sentence out in the same
   pull request.
2. Start the workflow `release` with **Stage it on npm** off. It checks the commit and packs the file.
3. Download the file from that run: `gh run download <run> -n package`.
4. Log in with `npm login`, and publish that file: `npm publish ./vue-hoverboard-<version>.tgz`.
5. Make the tag and the release on GitHub.

## Before the second version

Do this right before it: npm drops a new trust when nothing is published within two days.

1. Let npm trust the workflow. It may stage a version, and not publish one:

   ```bash
   npm trust github vue-hoverboard --file release.yml --repo AndrewBogdanovTSS/vue-hoverboard --env npm --allow-stage-publish
   ```

2. On GitHub, under Settings, Environments, limit the environment `npm` to the branch `main`.
3. When that version is out, choose "Require two-factor authentication and disallow tokens" in the settings of the package on
   npmjs.com.

The rules of npm are in its documentation about [trusted publishers](https://docs.npmjs.com/trusted-publishers/) and
[staged publishing](https://docs.npmjs.com/staged-publishing).
