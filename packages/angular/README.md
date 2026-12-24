# @anyseo/angular

Typed SEO for Angular: title, tags, canonical and sitemap from one definition per page.

```bash
npm install @anyseo/angular
npx anyseo init
```

`init` finds Angular in your project and writes the first files. It never overwrites one of yours.

## In a component

```ts
@Component({ template: "<h1>{{ post().title }}</h1>" })
export class Post {
	readonly slug = input.required<string>();
	readonly post = computed(() => getPost(this.slug()));

	constructor() {
		blogPost.useSeo(() => ({ params: { slug: this.slug() }, data: { post: this.post() } }));
	}
}
```

It follows the signals it reads.

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/angular/installation/).

## Requirements

`@angular/core` ^22.0.0, `@angular/platform-browser` ^22.0.0

[Guide for Angular](https://anyseo.dev/docs/v0/angular/) · [API](https://anyseo.dev/docs/v0/angular/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
