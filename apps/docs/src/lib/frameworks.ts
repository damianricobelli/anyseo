export const FRAMEWORKS = [
	{
		id: "next",
		name: "Next.js",
		route: "/[locale]/chair",
		use: "export const generateMetadata = chair.metadata();",
		live: false,
		page: {
			file: "app/blog/[slug]/page.tsx",
			lang: "tsx",
			code: 'import { blogPost } from "../../../seo";\n\nexport const generateMetadata = blogPost.metadata(async ({ slug }) => ({ post: await getPost(slug) }));',
		},
	},
	{
		id: "nuxt",
		name: "Nuxt",
		route: "/:locale()/chair",
		use: "chair.useSeo(() => ({ params }));",
		live: true,
		page: {
			file: "app/pages/blog/[slug].vue",
			lang: "vue",
			code: '<script setup lang="ts">\nimport { blogPost } from "#shared/seo";\n\nconst route = useRoute("blog-slug");\nconst { data: post } = await useAsyncData(\n\t() => `post-${route.params.slug}`,\n\t() => getPost(route.params.slug),\n);\n\nblogPost.useSeo(() => ({ params: route.params, data: post.value && { post: post.value } }));\n</script>',
		},
	},
	{
		id: "tanstack",
		name: "TanStack",
		route: "/$locale/chair",
		use: "head: chair.head,",
		live: true,
		page: {
			file: "src/routes/blog.$slug.tsx",
			lang: "tsx",
			code: 'import { blogPost } from "../seo";\n\nexport const Route = createFileRoute("/blog/$slug")({\n\tloader: async ({ params }) => ({ post: await getPost(params.slug) }),\n\thead: blogPost.head,\n\tcomponent: Page,\n});',
		},
	},
	{
		id: "react-router",
		name: "React Router",
		route: "/:locale/chair",
		use: "export const meta = chair.meta;",
		live: true,
		page: {
			file: "app/routes/post.tsx",
			lang: "tsx",
			code: 'import { blogPost } from "../seo";\nimport type { Route } from "./+types/post";\n\nexport const loader = async ({ params }: Route.LoaderArgs) => ({ post: await getPost(params.slug) });\nexport const meta: Route.MetaFunction = blogPost.meta;',
		},
	},
	{
		id: "svelte",
		name: "SvelteKit",
		route: "/[locale]/chair",
		use: "<chair.Seo {params} />",
		live: true,
		page: {
			file: "src/routes/blog/[slug]/+page.svelte",
			lang: "svelte",
			code: '<script lang="ts">\n\timport { blogPost } from "#lib/seo.ts";\n\n\tconst { params, data } = $props();\n</script>\n\n<blogPost.Seo {params} {data} />',
		},
	},
	{
		id: "astro",
		name: "Astro",
		route: "/[locale]/chair",
		use: "<Fragment set:html={chair.head({ params })} />",
		live: false,
		page: {
			file: "src/pages/blog/[slug].astro",
			lang: "astro",
			code: '---\nimport { blogPost } from "../../seo";\n\nexport async function getStaticPaths() {\n\tconst posts = await getPosts();\n\treturn posts.map((post) => ({ params: { slug: post.slug }, props: { post } }));\n}\nconst { slug } = Astro.params;\nconst { post } = Astro.props;\n---\n<head>\n\t<Fragment set:html={blogPost.head({ params: { slug }, data: { post } })} />\n</head>',
		},
	},
	{
		id: "angular",
		name: "Angular",
		route: "/:locale/chair",
		use: "chair.useSeo(() => ({ params: { locale: this.locale() } }));",
		live: true,
		page: {
			file: "src/app/post-page.ts",
			lang: "ts",
			code: "export class PostPage {\n\treadonly slug = input.required<string>();\n\treadonly post = httpResource<Post>(() => `/api/posts/${this.slug()}`);\n\n\tconstructor() {\n\t\tblogPost.useSeo(() => ({\n\t\t\tparams: { slug: this.slug() },\n\t\t\tdata: this.post.hasValue() ? { post: this.post.value() } : undefined,\n\t\t}));\n\t}\n}",
		},
	},
	{
		id: "vue",
		name: "Vue",
		route: "/:locale/chair",
		use: "chair.useSeo(() => ({ params }));",
		live: true,
		page: {
			file: "src/pages/blog/[slug].vue",
			lang: "vue",
			code: '<script setup lang="ts">\nimport { blogPost } from "../../seo";\n\nconst route = useRoute("/blog/[slug]");\nconst post = ref<Post>();\nwatch(() => route.params.slug, async (slug) => {\n\tpost.value = await getPost(slug);\n}, { immediate: true });\n\nblogPost.useSeo(() => ({ params: route.params, data: post.value && { post: post.value } }));\n</script>',
		},
	},
] as const;
export type FrameworkId = (typeof FRAMEWORKS)[number]["id"];

/** In the order a reader feels them: what a crawler gets, and what stops each one here. */
export const MISTAKES = {
	"no-metadata": {
		name: "A page with no title or description",
		code: "SEO002",
		live: "The page builds and goes out without them. Google makes up a title and a text from whatever it finds in it.",
		with: "Does not compile",
		how: "The route exists in your router and has no definition, so the typecheck names it.",
		says: `Property '"Route without SEO: /about"' is missing`,
	},
	"incomplete-product": {
		name: "Product data Google rejects",
		code: "SEO013",
		live: "The product has a name and no offer, review or rating. It is valid for schema.org, but Google shows no price for it.",
		with: "Does not compile",
		how: "The product builder asks for what Google asks for.",
		says: `product({ name: "The chair" })  // needs offers, review or aggregateRating`,
	},
	"draft-in-sitemap": {
		name: "A noindex draft in the sitemap",
		code: "SEO005",
		live: "The sitemap asks Google to visit a page that then asks not to be indexed.",
		with: "Left out by itself",
		how: "The same definition writes the noindex tag and decides the sitemap, so they cannot disagree.",
		says: "meta: ({ post }) => post.draft ? { index: false, … } : { … }",
	},
	"forgotten-page": {
		name: "A page missing from the sitemap",
		code: "SEO006",
		live: "The page is online and the sitemap does not have it, so Google may take longer to find it.",
		with: "Listed by itself",
		how: "Pages in the app are the sitemap. One with parameters and no list is a type error.",
		says: "Missing .list() for: /blog/[slug]",
	},
	"one-way-translation": {
		name: "A translation that does not link back",
		code: "SEO011",
		live: "A page points to its translation, and the translation does not point back. Google ignores the pair.",
		with: "Linked both ways",
		how: "All the languages of a page come from one definition, so each one lists the others.",
		says: `site.page("/[locale]/guide", { … })`,
	},
	"redirect-in-sitemap": {
		name: "An old address still in the sitemap",
		code: "SEO009",
		live: "The sitemap sends Google to an address that only redirects to another.",
		with: "Caught by check",
		how: "Types cannot see your redirects. The command visits the built site and finds them.",
		says: "npx @anyseo/cli check",
	},
} as const;
export type Mistake = keyof typeof MISTAKES;
