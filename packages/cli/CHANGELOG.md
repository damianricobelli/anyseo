# @anyseo/cli

## 0.2.1

### Patch Changes

- ba4932e: `check`, `diff` and `explain` show their progress while they read a running site, and read it faster. A pipe, CI and `--json` still get the report alone.
  
  When pages of the sitemap are left out, the message gives the exact `--max` that reads them all.
- @anyseo/core@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [c4be504]
  - @anyseo/core@0.2.0

## 0.1.1

### Patch Changes

- 5841568: The command is now the package `@anyseo/cli`: run it with `npx @anyseo/cli check`. Once installed, it is still called `anyseo`. The links in errors and in every README go to the docs that are online.
- Updated dependencies [5841568]
  - @anyseo/core@0.1.1

## 0.1.0

### Minor Changes

- 95b7e72: First release: one typed definition per page for Next.js, Nuxt, TanStack, React Router, SvelteKit, Astro, Angular and Vue, and for any site, `anyseo check` to find its mistakes and `anyseo diff` to see what a new version would lose.

### Patch Changes

- Updated dependencies [95b7e72]
  - @anyseo/core@0.1.0
