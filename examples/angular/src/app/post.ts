import { afterNextRender, Component, computed, DestroyRef, inject, input, signal } from "@angular/core";
import { getPost, onEdit } from "@examples/data";
import { blogPost } from "./seo";

@Component({ template: "<article><h1>{{ post().title }}</h1><p>{{ post().excerpt }}</p></article>" })
export class Post {
	readonly slug = input.required<string>();
	readonly edits = signal(0);
	readonly post = computed(() => {
		this.edits();
		return getPost(this.slug());
	});
	constructor() {
		blogPost.useSeo(() => ({ params: { slug: this.slug() }, data: { post: this.post() } }));
		const destroy = inject(DestroyRef);
		afterNextRender(() => destroy.onDestroy(onEdit(() => this.edits.update((count) => count + 1))));
	}
}
