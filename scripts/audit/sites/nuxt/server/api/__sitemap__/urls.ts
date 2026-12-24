export default defineSitemapEventHandler(() =>
	["/old", "/en/guide", "/es/guide", "/blog/hello", "/blog/secret"].map((loc) => ({ loc })),
);
