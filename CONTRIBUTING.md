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

A new rule needs a code that was never used, a sentence, a fix, a test and its entry in the [list of errors](apps/docs/src/content/docs/errors.mdx).

## Releases

Merging to `main` opens a "chore: new release" pull request with the changesets that are waiting. Merging that one publishes every package to npm and creates the GitHub releases.

The site deploys on Vercel from `apps/docs`, with the settings in its `vercel.json`. `pnpm build:site` runs the same build.
