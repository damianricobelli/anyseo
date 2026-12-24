<p align="center">
  <img src="apps/docs/public/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="720" />
</p>

anyseo is typed SEO for the framework you already use. Define each page once: its head, sitemap, translations and structured data come from there, and a route without SEO is a type error.

```bash
npx anyseo init
```

```ts
// seo.ts
import { defineSite } from "@anyseo/next";

export const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	title: (page) => `${page} · Acme`,
});

export const home = site.page("/", {
	meta: { title: "Home", description: "Chairs that last." },
});
```

```text
Property '"Route without SEO: /about"' is missing
```

Read the documentation at [anyseo.dev](https://anyseo.dev/docs/start/).

## Packages

| Package | For |
| --- | --- |
| [`@anyseo/next`](packages/next) | Next.js |
| [`@anyseo/nuxt`](packages/nuxt) | Nuxt |
| [`@anyseo/tanstack`](packages/tanstack) | TanStack Router and Start |
| [`@anyseo/react-router`](packages/react-router) | React Router |
| [`@anyseo/svelte`](packages/svelte) | SvelteKit |
| [`@anyseo/astro`](packages/astro) | Astro |
| [`@anyseo/angular`](packages/angular) | Angular |
| [`@anyseo/vue`](packages/vue) | Vue |
| [`@anyseo/vite`](packages/vite) | Single-page apps: one HTML per page |
| [`@anyseo/core`](packages/core) | Everything else. No dependencies |
| [`anyseo`](packages/cli) | The command: `check`, `diff`, `explain`, `init`, `emit` and `mcp` |

## Why

We built one shop in 8 frameworks with the same 6 SEO mistakes. 42 of 48 went live without an error. [See the audit](https://anyseo.dev/audit/), or run it: `pnpm audit:frameworks`.

You can check your own site without installing anything:

```bash
npx anyseo check https://your-site.com
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). MIT.
