import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { metadataBase: new URL("https://acme.com") };

export default function Layout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body>
				<nav>
					<a href="/about">About</a> <a href="/chair">Chair</a> <a href="/en/guide">Guide</a>{" "}
					<a href="/es/guide">Guía</a> <a href="/blog/hello">Hello</a> <a href="/blog/secret">Draft</a>
				</nav>
				{children}
			</body>
		</html>
	);
}
