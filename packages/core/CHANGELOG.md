# @anyseo/core

## 0.2.1

No changes in this release.

## 0.2.0

### Minor Changes

- c4be504: Fixes from a full audit of the library and the command, before the launch.
  
  **You may have to change**
  
  - `alternates` with parameters names every language: use `false` where there is no translation.
  - A page without parameters whose `meta` reads data needs `.list()` to be in the sitemap.
  - `jobPosting` takes `address: { country, … }`, or `remote` for a job done from anywhere.
  
  **New**
  
  - `organization` and `webSite`: the logo and the name that Google shows for your site.
  - `preview`, for the site or a page: `max-image-preview:large`, the length of the text, or none.
  - The sitemap lists the images of each page.
  - `<html lang>` with the language of each page in Nuxt, Vue, Angular and prerendered HTML.
  - Two new checks: a hreflang that is not a language, such as `en-UK` (SEO019), and an `<html lang>` that is not the language of the page (SEO020).
  
  **Library**
  
  - Routes with several parameters in one segment (`/[a]-[b]`), prefixes (`/post-[id]`), matchers (`/[id=int]`) and patterns (`/:id(\d+)`).
  - A site in a folder, such as `https://user.github.io/repo`, keeps it in every address.
  - With a route per language, each page speaks the language of its own path.
  - A wrong `lastmod`, a `.` or `..` parameter and a language left out are now clear errors: SEO108, SEO101 and SEO107.
  - Prerendered HTML: only the tags of the `head` are replaced, and a second run changes nothing.
  - Angular: a page takes its tags away when it closes. Next: `JsonLd` decodes the parameters, and `other.robots` reaches the page. Vue: a page on its way out does not fail.
  
  **Command**
  
  - A site that is down, or a folder without HTML, no longer passes: exit code 2.
  - One page that fails or hangs does not stop the rest.
  - New check, SEO018: links to pages that do not answer.
  - A canonical that names another host, such as `localhost`, is an error in `check` and in `diff`.
  - `--max` is a real limit and says how many pages it left out.
  - `init` in Next handles `cacheComponents` and an existing `sitemap.ts`.

## 0.1.1

### Patch Changes

- 5841568: The command is now the package `@anyseo/cli`: run it with `npx @anyseo/cli check`. Once installed, it is still called `anyseo`. The links in errors and in every README go to the docs that are online.

## 0.1.0

### Minor Changes

- 95b7e72: First release: one typed definition per page for Next.js, Nuxt, TanStack, React Router, SvelteKit, Astro, Angular and Vue, and for any site, `anyseo check` to find its mistakes and `anyseo diff` to see what a new version would lose.
