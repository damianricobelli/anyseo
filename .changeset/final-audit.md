---
"@anyseo/core": minor
---

Fixes from a full audit of the library and the command, before the launch.

**You may have to change**

- `alternates` with parameters names every language: use `false` where there is no translation.
- A page without parameters whose `meta` reads data needs `.list()` to be in the sitemap.
- `jobPosting` takes `address: { country, … }`, or `remote` for a job done from anywhere.

**Library**

- Routes with several parameters in one segment (`/[a]-[b]`), prefixes (`/post-[id]`), matchers (`/[id=int]`) and patterns (`/:id(\d+)`).
- A site in a folder, such as `https://user.github.io/repo`, keeps it in every address.
- With a route per language, each page speaks the language of its own path.
- A wrong `lastmod`, a `.` or `..` parameter and a language left out are now clear errors: SEO108, SEO101 and SEO107.
- Prerendered HTML: only the tags of the `head` are replaced, and a second run changes nothing.
- Angular: a page takes its tags away when it closes. Next: `JsonLd` decodes the parameters. Vue: a page on its way out does not fail.

**Command**

- A site that is down, or a folder without HTML, no longer passes: exit code 2.
- One page that fails or hangs does not stop the rest.
- New check, SEO018: links to pages that do not answer.
- A canonical that names another host, such as `localhost`, is an error in `check` and in `diff`.
- `--max` is a real limit and says how many pages it left out.
- `init` in Next handles `cacheComponents` and an existing `sitemap.ts`.
