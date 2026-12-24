<!-- anyseo:start -->
## SEO

Every page is defined once in `seo.ts`. Head, canonical, sitemap and social tags come from it: do not write them by hand.

- New route: the typecheck fails with `Route without SEO: /path`. Add `site.page("/path", …)` and put it in `site.app([…])`, in `seo.server.ts`.
- Route with parameters: list its URLs with `.list()`, only in `seo.server.ts`, so the database stays out of the browser.
- Private route: add it to `ignore`. A page that must not be indexed: `index: false`.
- Done means: the typecheck passes, the site builds and `npx @anyseo/cli check --json` exits with 0.
- One page: `npx @anyseo/cli explain /path --json`. Full guide: `node_modules/@anyseo/cli/docs/guide.md`.
<!-- anyseo:end -->
