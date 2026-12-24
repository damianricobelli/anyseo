# Contributing to anyseo

Use the Node.js version in `.nvmrc` and the pnpm version in `package.json`.

1. `pnpm install`
2. `pnpm build:packages`
3. `pnpm dev` opens the docs. Run `pnpm live` once before it: it builds the examples that run inside the docs.

| Folder | What is in it |
| --- | --- |
| `packages/core` | The definitions, with no framework |
| `packages/*` | One thin binding per framework |
| `packages/cli` | The command and its rules |
| `examples/*` | The same site in each framework. They are also the integration tests |
| `apps/docs` | The site, in Astro |
| `scripts` | The audit, the evals and the checks of the docs |

## Before a pull request

- `pnpm typecheck` and `pnpm --filter <package> test` for what you changed. `pnpm check` runs everything.
- `pnpm format-and-lint:fix`
- `pnpm changeset`, if a published package changes. All of them share one version.
- For the docs: `pnpm test:live` tries the eight examples and `pnpm layout-shift <name>` measures what moves on a slow phone. Both need Google Chrome and a build.

A new rule needs a code that was never used, a sentence, a fix, a test and its entry in the [list of errors](apps/docs/content/v0/core/errors.mdx).

## The docs

Each framework has its own docs, written once in `apps/docs/content/v0`: `shared` has the pages of all of them, `frameworks` what only one has, and `core` the ones with no framework. [`content.ts`](apps/docs/src/lib/content.ts) explains the few marks they use. The build stops if a link goes nowhere or a framework lacks a part.

The changelog of each framework comes from the changesets and the `CHANGELOG.md` of the packages it installs. Do not write it by hand.

For a new major, copy `content/v0` to `content/v1` and add `v1` first in [`versions.ts`](apps/docs/src/lib/versions.ts).

## Releases

Merging to `main` opens a "chore: new release" pull request with the changesets that are waiting. Merging that one publishes every package to npm and creates the GitHub releases.

The site deploys on Vercel from `apps/docs`, with the settings in its `vercel.json`. `pnpm build:site` runs the same build.
