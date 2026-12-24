import Link from "next/link";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body>
				<nav>
					<Link href="/">Home</Link> <Link href="/about">About</Link> <Link href="/chair">Chair</Link>{" "}
					<Link href="/en/guide">Guide</Link> <Link href="/es/guide">Guía</Link> <Link href="/blog/hello">Hello</Link>{" "}
					<Link href="/blog/chairs">Chairs</Link> <Link href="/blog/secret">Draft</Link>{" "}
				</nav>
				{children}
			</body>
		</html>
	);
}
