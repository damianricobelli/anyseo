---
"@anyseo/core": minor
"@anyseo/cli": minor
---

The language can be in the URL and not in the route. When a middleware or the router rewrites `/es/privacy` to `/privacy`, `defineSite` takes two functions:

- `localize(url, locale)` writes the address of a page in each language: a prefix, a domain, a translated path, or a final slash only in some pages.
- `locale()` says which language is being read.

The canonical, hreflang, `x-default`, every framework's head and the sitemap, with one entry per language, come from them. `page.url`, `page.path`, `page.resolve` and the entries of `.list()` also take a language. A route with a `locale` or `lang` parameter works as before.

`og:locale` names a country, as Open Graph asks: `en` is now `en_US`, and `es-419` is `es_LA`. `ogLocale` changes it by language.

`site.app(pages, { images: false })` leaves the images out of the sitemap, for those drawn on request.

`anyseo check` reads one domain of a site that has one per language, and finds the file of a page whose route does not have the language. SEO013 no longer sends you to a builder when the data does not exist: remove that type or use another one, and never invent a review or a rating.
