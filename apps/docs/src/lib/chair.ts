import type { FrameworkId } from "./frameworks";
import type { Draft } from "./preview";

/** Where each framework keeps the definition, and the page that uses it. */
export const CHAIR: Record<FrameworkId, { seo: string; file: string; code: string }> = {
	next: {
		seo: "seo.ts",
		file: "app/[locale]/chair/page.tsx",
		code: `import { chair } from "../../../seo";

export const generateMetadata = chair.metadata();

export default async function Page({ params }: PageProps<"/[locale]/chair">) {
  return (
    <>
      <chair.JsonLd params={await params} />
      <h1>The Oak chair</h1>
    </>
  );
}`,
	},
	nuxt: {
		seo: "shared/seo.ts",
		file: "app/pages/[locale]/chair.vue",
		code: `<script setup lang="ts">
import { chair } from "#shared/seo";

const { params } = useRoute("locale-chair");
chair.useSeo(() => ({ params }));
</script>

<template>
  <h1>The Oak chair</h1>
</template>`,
	},
	tanstack: {
		seo: "src/seo.ts",
		file: "src/routes/$locale.chair.tsx",
		code: `import { createFileRoute } from "@tanstack/react-router";
import { chair } from "../seo";

export const Route = createFileRoute("/$locale/chair")({
  head: chair.head,
  component: () => <h1>The Oak chair</h1>,
});`,
	},
	"react-router": {
		seo: "app/seo.ts",
		file: "app/routes/chair.tsx",
		code: `import { chair } from "../seo";

export const meta = chair.meta;

export default function Page() {
  return <h1>The Oak chair</h1>;
}`,
	},
	svelte: {
		seo: "src/lib/seo.ts",
		file: "src/routes/[locale]/chair/+page.svelte",
		code: `<script lang="ts">
  import { chair } from "#lib/seo.ts";

  const { params } = $props();
</script>

<chair.Seo {params} />
<h1>The Oak chair</h1>`,
	},
	astro: {
		seo: "src/seo.ts",
		file: "src/pages/[locale]/chair.astro",
		code: `---
import Layout from "../../Layout.astro";
import { chair, site } from "../../seo";

export const getStaticPaths = () => site.config.locales!.map((locale) => ({ params: { locale } }));
const { locale } = Astro.params;
---
<Layout head={chair.head({ params: { locale } })}>
  <h1>The Oak chair</h1>
</Layout>`,
	},
	angular: {
		seo: "src/app/seo.ts",
		file: "src/app/chair.ts",
		code: `import { chair } from "./seo";

@Component({ template: "<h1>The Oak chair</h1>" })
export class Chair {
  readonly locale = input.required<"en" | "es">();

  constructor() {
    chair.useSeo(() => ({ params: { locale: this.locale() } }));
  }
}`,
	},
	vue: {
		seo: "src/seo.ts",
		file: "src/pages/[locale]/chair.vue",
		code: `<script setup lang="ts">
import { useRoute } from "vue-router";
import { chair } from "../../seo";

const { params } = useRoute("/[locale]/chair");
chair.useSeo(() => ({ params }));
</script>

<template>
  <h1>The Oak chair</h1>
</template>`,
	},
};

export type Field = keyof Draft;

/** The definition as the reader would write it. The number of lines never changes. */
export function definition(id: FrameworkId, route: string, draft: Draft): { text: string; fields?: Field[] }[] {
	const text = JSON.stringify;
	return [
		{ text: `import { defineSite, product } from "@anyseo/${id}";` },
		{ text: "" },
		{ text: "export const site = defineSite({" },
		{ text: `  url: "https://acme.com",` },
		{ text: `  name: "Acme",` },
		{ text: "  title: (page) => `${page} · Acme`," },
		{ text: `  locales: [${draft.languages.map((code) => text(code)).join(", ")}],`, fields: ["languages"] },
		{ text: `  defaultLocale: "en",` },
		{ text: "});" },
		{ text: "" },
		{ text: `export const chair = site.page("${route}", {` },
		{ text: "  meta: {" },
		{ text: `    title: ${text(draft.title)},`, fields: ["title"] },
		{
			text: `    ${draft.described ? "" : "// "}description: ${text(draft.description)},`,
			fields: ["description", "described"],
		},
		{ text: `    index: ${draft.indexed},`, fields: ["indexed"] },
		{ text: "    schema: [product({" },
		{ text: `      name: ${text(draft.title)},`, fields: ["title"] },
		{
			text: `      offers: { price: ${draft.price || 1}, currency: "USD", availability: "InStock" },`,
			fields: ["price"],
		},
		{ text: "    })]," },
		{ text: "  }," },
		{
			text:
				draft.languages.length > 1
					? `  // ${draft.languages.length} languages, each one linked to the others`
					: "  // One language. Add another to the list, and this page is ready",
			fields: ["languages"],
		},
		{ text: "});" },
	];
}
