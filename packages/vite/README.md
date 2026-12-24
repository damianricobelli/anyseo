# @anyseo/vite

For single-page apps: one HTML per route with its own head, plus sitemap and robots.txt.

A single-page app sends the same HTML for every address, and most link previews do not run its JavaScript. This plugin writes one HTML per page with its own head. The content is still drawn in the browser.

```bash
npm install @anyseo/vite
```

```ts
import anyseo from "@anyseo/vite";

export default defineConfig({ plugins: [anyseo()] });
```

Requires `vite` ^8.0.0. See it in use in the [guide for Vue](https://anyseo.dev/docs/frameworks/vue/).

MIT
