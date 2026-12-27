# @anyseo/cli

## 0.3.3

### Patch Changes

- e77456f: A page with no description is a warning, and not an error: Google does not require one, and writes its own text without it. `anyseo check` no longer exits with 1 for that alone. `--strict` still does.
- @anyseo/core@0.3.3

## 0.3.2

### Patch Changes

- a673586: A report made to be read. In a terminal, `check` and `diff` group the pages of each problem, with a table of all of them, the fix, how much of the site has no problems and what to run next. `--all` shows every page. `explain` shows the page as a search result, and `init`, `emit`, `--help` and the errors have the same look.
  
  Pipes, CI and `--json` get what they got before. `FORCE_COLOR=1` asks for the new report there too.
- @anyseo/core@0.3.2

## 0.3.1

### Patch Changes

- 87f6ff5: `anyseo check` and `anyseo diff` no longer run out of memory on sites with thousands of pages. Each page kept its whole HTML in memory after it was read.
- @anyseo/core@0.3.1

## 0.3.0

### Minor Changes

- f6d41ce: The language can be in the URL and not in the route. When a middleware or the router rewrites `/es/privacy` to `/privacy`, `defineSite` takes two functions:
  
  - `localize(url, locale)` writes the address of a page in each language: a prefix, a domain, a translated path, or a final slash only in some pages.
  - `locale()` says which language is being read.
  
  The canonical, hreflang, `x-default`, every framework's head and the sitemap, with one entry per language, come from them. `page.url`, `page.path`, `page.resolve` and the entries of `.list()` also take a language. A route with a `locale` or `lang` parameter works as before.
  
  `og:locale` names a country, as Open Graph asks: `en` is now `en_US`, and `es-419` is `es_LA`. `ogLocale` changes it by language.
  
  `site.app(pages, { images: false })` leaves the images out of the sitemap, for those drawn on request.
  
  `anyseo check` reads one domain of a site that has one per language, and finds the file of a page whose route does not have the language. SEO013 no longer sends you to a builder when the data does not exist: remove that type or use another one, and never invent a review or a rating.

### Patch Changes

- Updated dependencies [f6d41ce]
  - @anyseo/core@0.3.0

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
