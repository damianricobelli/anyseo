<p align="center">
  <a href="https://anyseo.vercel.app"><img src="https://anyseo.vercel.app/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="600" /></a>
</p>

# @anyseo/vite

Vite plugin that gives each page of a single-page app its own HTML and head, plus sitemap.xml and robots.txt.

A single-page app sends the same HTML for every address, and most link previews do not run its JavaScript. This plugin writes one HTML per page with its own head. The content is still drawn in the browser.

```bash
npm install @anyseo/vite
```

```ts
import anyseo from "@anyseo/vite";

export default defineConfig({ plugins: [anyseo()] });
```

Requires `vite` ^8.0.0. See it in use in the [guide for Vue](https://anyseo.vercel.app/docs/v0/vue/).

MIT
