<p align="center">
  <a href="https://anyseo.vercel.app"><img src="apps/docs/public/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="760" /></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@anyseo/core"><img src="https://img.shields.io/npm/v/%40anyseo%2Fcore?color=2459e0&label=npm" alt="Version on npm" /></a>
  <a href="https://github.com/damianricobelli/anyseo/actions/workflows/checks.yml"><img src="https://img.shields.io/github/actions/workflow/status/damianricobelli/anyseo/checks.yml?branch=main&label=checks" alt="Checks" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2459e0" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://anyseo.vercel.app/docs/"><b>Docs</b></a> ·
  <a href="https://anyseo.vercel.app"><b>Try it live</b></a> ·
  <a href="https://anyseo.vercel.app/audit/"><b>The audit</b></a> ·
  <a href="https://anyseo.vercel.app/docs/v0/core/cli/"><b>Command line</b></a>
</p>

**anyseo is typesafe SEO for the framework you already use.** You define each page once. Its title, canonical, translations, social tags, structured data and sitemap all come from there, and a route without SEO does not compile.

## Try it on your site, before you install anything

```bash
npx @anyseo/cli check https://your-site.com
```

It reads any site, made with anything, and finds 20 kinds of mistakes. Each one comes with its fix:

```text
error SEO005 /about  The sitemap offers a page that asks not to be indexed.
      Pass its data to .list(), so it leaves the sitemap, or make it indexable.
```

## Define a page once

```ts
// seo.ts. The same in every framework: only the name of the package changes.
import { defineSite } from "@anyseo/next";

export const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	title: (page) => `${page} · Acme`,
});

export const blogPost = site.page("/blog/[slug]", {
	meta: ({ post }: { post: Post }) =>
		post.draft
			? { index: false, title: post.title }
			: { title: post.title, description: post.excerpt, type: "article" },
});
```

Then use it with the data your page already loads. anyseo never fetches:

```tsx
// app/blog/[slug]/page.tsx
export const generateMetadata = blogPost.metadata(({ slug }) => loadPost(slug));
```

A draft gets its `noindex` and leaves the sitemap in the same line, so the two never disagree.

## What you get

**The compiler finds what is missing.** anyseo reads the routes your framework generates. Add a page, forget its SEO, and the typecheck names it:

```text
Property '"Route without SEO: /about"' is missing
```

**Your loader feeds it.** `loader`, `useAsyncData`, `load`, `httpResource`, `getStaticPaths`: whatever your framework calls it, its result goes to the head and the sitemap. If a field can be empty, you are asked for a fallback.

**Any number of languages.** Write `locales: ["en", "es", "ja", "pt-BR"]` and every version of a page links to all the others, in the head and in the sitemap. Forget the texts of one and it does not compile. The language can be in the route, or only in the URL: a prefix, a domain or a translated path.

**Rich results that Google accepts.** `product()`, `article()`, `breadcrumbs()` and the rest ask for what Google asks for, not only for what schema.org allows.

**A release that cannot drop your pages in silence.** `diff` compares the site that is live with the one you are about to publish, even if you changed framework in between:

<p align="center">
  <img src=".github/assets/diff.gif" alt="anyseo diff finds a page that disappeared and another with a new noindex, and exits with 1" width="760" />
</p>

**A finish line for your coding agent.** Stable codes, `--json`, exit codes, an MCP server, and a guide that ships inside the package. `npx @anyseo/cli init --agents` writes the section for your `AGENTS.md`.

## Get started

In your project:

```bash
npx @anyseo/cli init
```

It finds your framework, writes the first files, never overwrites one of yours, and prints what to install. Or go straight to your framework:

| | Package | Docs |
| --- | --- | --- |
| Next.js | [`@anyseo/next`](packages/next) | [Get started](https://anyseo.vercel.app/docs/v0/next/) |
| Nuxt | [`@anyseo/nuxt`](packages/nuxt) | [Get started](https://anyseo.vercel.app/docs/v0/nuxt/) |
| TanStack Router and Start | [`@anyseo/tanstack`](packages/tanstack) | [Get started](https://anyseo.vercel.app/docs/v0/tanstack/) |
| React Router | [`@anyseo/react-router`](packages/react-router) | [Get started](https://anyseo.vercel.app/docs/v0/react-router/) |
| SvelteKit | [`@anyseo/svelte`](packages/svelte) | [Get started](https://anyseo.vercel.app/docs/v0/svelte/) |
| Astro | [`@anyseo/astro`](packages/astro) | [Get started](https://anyseo.vercel.app/docs/v0/astro/) |
| Angular | [`@anyseo/angular`](packages/angular) | [Get started](https://anyseo.vercel.app/docs/v0/angular/) |
| Vue | [`@anyseo/vue`](packages/vue) | [Get started](https://anyseo.vercel.app/docs/v0/vue/) |
| Anything else | [`@anyseo/core`](packages/core), with no dependencies | [Get started](https://anyseo.vercel.app/docs/v0/core/) |

There are two more: [`@anyseo/cli`](packages/cli), the command, and [`@anyseo/vite`](packages/vite), which gives each page of a single-page app its own HTML.

## Why it exists

We built the same shop in eight frameworks and made six common SEO mistakes in each one, on purpose. **42 of 48 went live without a warning.** Frameworks give you a place to write tags. None of them compares the tags with the sitemap, the translations or the site you had yesterday.

[See the eight side by side](https://anyseo.vercel.app/audit/), or run it yourself with `pnpm audit:frameworks`.

## What it will not do

It does not write your titles or promise a position. It makes sure that what you wrote is what gets published. On Nuxt it does not replace Nuxt SEO: it can feed it. An app drawn only in the browser still needs a server or a prerender.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains the setup, and [`examples`](examples) has the same site in all eight frameworks.

[MIT](LICENSE)
