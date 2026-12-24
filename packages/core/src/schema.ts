// Builders typed after what Google requires for a rich result, not after what
// Schema.org allows. Sources: developers.google.com/search/docs/appearance/structured-data,
// read on 2026-12-24.

import type { Url } from "./types";

export type SchemaNode = { readonly "@type": string | readonly string[] } & Readonly<Record<string, unknown>>;

/** What `anyseo check` requires of each type. A nested list means "at least one of". */
export const REQUIRED: Readonly<Record<string, readonly (string | readonly string[])[]>> = {
	Product: ["name", ["offers", "review", "aggregateRating"]],
	Event: ["name", "startDate", "location"],
	Recipe: ["name", "image"],
	JobPosting: [
		"title",
		"description",
		"datePosted",
		"hiringOrganization",
		["jobLocation", "applicantLocationRequirements"],
	],
	LocalBusiness: ["name", "address"],
	VideoObject: ["name", "thumbnailUrl", "uploadDate"],
	SoftwareApplication: ["name", "offers", ["aggregateRating", "review"]],
	BreadcrumbList: ["itemListElement"],
	WebSite: ["name", "url"],
};

type AtLeastOne<T> = { [K in keyof T]-?: Required<Pick<T, K>> & Partial<Omit<T, K>> }[keyof T];
type When = Date | string;
/** Any other Schema.org property, passed through as written. */
type More = { more?: Readonly<Record<string, unknown>> };

export interface Offer {
	price: number;
	currency: string;
	availability?: "InStock" | "OutOfStock" | "PreOrder" | "BackOrder";
	url?: string;
}
export interface Rating {
	value: number;
	count: number;
}
export interface Review {
	author: string;
	rating: number;
	body?: string;
}

const when = (value: When | undefined) => (value instanceof Date ? value.toISOString() : value);
const offers = (value: Offer | readonly Offer[] | undefined) => {
	const one = (offer: Offer) => ({
		"@type": "Offer",
		price: offer.price,
		priceCurrency: offer.currency,
		availability: offer.availability && `https://schema.org/${offer.availability}`,
		url: offer.url,
	});
	return value && (Array.isArray(value) ? value.map(one) : one(value as Offer));
};
const rating = (value: Rating | undefined) =>
	value && { "@type": "AggregateRating", ratingValue: value.value, reviewCount: value.count };
const review = (value: Review | undefined) =>
	value && {
		"@type": "Review",
		author: { "@type": "Person", name: value.author },
		reviewRating: { "@type": "Rating", ratingValue: value.rating },
		reviewBody: value.body,
	};
const node = (type: string, properties: Record<string, unknown>, more: More["more"]): SchemaNode => ({
	"@type": type,
	...properties,
	...more,
});

export const product = ({
	more,
	...value
}: {
	name: string;
	image?: string | readonly string[];
	description?: string;
	brand?: string;
	sku?: string;
} & AtLeastOne<{
	offers: Offer | readonly Offer[];
	aggregateRating: Rating;
	review: Review;
}> &
	More) =>
	node(
		"Product",
		{
			...value,
			brand: value.brand && { "@type": "Brand", name: value.brand },
			offers: offers(value.offers),
			aggregateRating: rating(value.aggregateRating),
			review: review(value.review),
		},
		more,
	);

export const article = ({
	more,
	...value
}: {
	headline: string;
	image?: string | readonly string[];
	published?: When;
	modified?: When;
	author?: string | readonly string[];
} & More) =>
	node(
		"Article",
		{
			headline: value.headline,
			image: value.image,
			datePublished: when(value.published),
			dateModified: when(value.modified),
			author: value.author && [value.author].flat().map((name) => ({ "@type": "Person", name })),
		},
		more,
	);

/** In order, from the first level to the current page. */
export const breadcrumbs = (items: readonly { name: string; url: string }[]) =>
	node(
		"BreadcrumbList",
		{
			itemListElement: items.map((item, index) => ({
				"@type": "ListItem",
				position: index + 1,
				name: item.name,
				item: item.url,
			})),
		},
		undefined,
	);

export const event = ({
	more,
	...value
}: { name: string; start: When; end?: When; location: { name?: string; address: string } } & More) =>
	node(
		"Event",
		{
			name: value.name,
			startDate: when(value.start),
			endDate: when(value.end),
			location: { "@type": "Place", ...value.location },
		},
		more,
	);

export const recipe = ({ more, ...value }: { name: string; image: string | readonly string[] } & More) =>
	node("Recipe", value, more);

/** Google asks for the country. The rest helps people nearby to find it. */
export interface Address {
	country: string;
	region?: string;
	city?: string;
	street?: string;
	postalCode?: string;
}
const postal = (value: Address) => ({
	"@type": "PostalAddress",
	streetAddress: value.street,
	addressLocality: value.city,
	addressRegion: value.region,
	postalCode: value.postalCode,
	addressCountry: value.country,
});

export const jobPosting = ({
	more,
	...value
}: { title: string; description: string; posted: When; organization: string } & (
	| { address: Address; remote?: undefined }
	/** Fully remote. The value is the country, or countries, people can work from. */
	| { address?: undefined; remote: string | readonly string[] }
) &
	More) =>
	node(
		"JobPosting",
		{
			title: value.title,
			description: value.description,
			datePosted: when(value.posted),
			hiringOrganization: { "@type": "Organization", name: value.organization },
			jobLocation: value.address && { "@type": "Place", address: postal(value.address) },
			...(value.remote && {
				jobLocationType: "TELECOMMUTE",
				applicantLocationRequirements: [value.remote].flat().map((name) => ({ "@type": "Country", name })),
			}),
		},
		more,
	);

export const localBusiness = ({
	more,
	...value
}: { name: string; address: string | Address; telephone?: string; url?: string } & More) =>
	node(
		"LocalBusiness",
		{ ...value, address: typeof value.address === "string" ? value.address : postal(value.address) },
		more,
	);

export const video = ({
	more,
	...value
}: { name: string; thumbnail: string | readonly string[]; uploaded: When; description?: string } & More) =>
	node(
		"VideoObject",
		{
			name: value.name,
			description: value.description,
			thumbnailUrl: value.thumbnail,
			uploadDate: when(value.uploaded),
		},
		more,
	);

export const softwareApplication = ({
	more,
	...value
}: { name: string; offers: Offer } & AtLeastOne<{ aggregateRating: Rating; review: Review }> & More) =>
	node(
		"SoftwareApplication",
		{
			name: value.name,
			offers: offers(value.offers),
			aggregateRating: rating(value.aggregateRating),
			review: review(value.review),
		},
		more,
	);

/** Who is behind the site. Google takes the logo from here. Put it in the home page. */
export const organization = ({
	more,
	...value
}: {
	name: string;
	url: Url;
	/** At least 112×112 pixels. */
	logo: Url;
	description?: string;
	/** Your profiles in other places, such as LinkedIn or GitHub. */
	sameAs?: readonly Url[];
	email?: string;
	telephone?: string;
	address?: Address;
} & More) => node("Organization", { ...value, address: value.address && postal(value.address) }, more);

/** The name that Google shows above your results. It reads it only from the home page. */
export const webSite = ({
	more,
	...value
}: {
	name: string;
	url: Url /** In case Google does not use the first one. */;
	alternateName?: string | readonly string[];
} & More) => node("WebSite", value, more);

/**
 * Any other type. Pair it with `schema-dts` for its types: `raw<WithContext<Course>>({...})`.
 * Nothing here checks Google's requirements; `anyseo check` still does.
 */
export const raw = <T extends { "@type": string | readonly string[] }>(value: T) => value as unknown as SchemaNode;

export interface SchemaIssue {
	type: string;
	missing: string;
}
/** What a JSON-LD value lacks for a rich result. */
export function validate(value: unknown): SchemaIssue[] {
	if (Array.isArray(value)) return value.flatMap(validate);
	if (!value || typeof value !== "object") return [];
	const data = value as Record<string, unknown>;
	if (Array.isArray(data["@graph"])) return data["@graph"].flatMap(validate);
	const has = (key: string) =>
		data[key] != null && data[key] !== "" && !(Array.isArray(data[key]) && !data[key].length);
	return [data["@type"]].flat().flatMap((type) =>
		(REQUIRED[String(type)] ?? []).flatMap((rule) => {
			const keys = typeof rule === "string" ? [rule] : rule;
			return keys.some(has) ? [] : [{ type: String(type), missing: keys.join(", ") }];
		}),
	);
}
