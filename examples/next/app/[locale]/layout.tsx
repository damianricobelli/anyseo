import { Shell } from "../../shell";

export default async function Layout({ children, params }: LayoutProps<"/[locale]">) {
	return <Shell lang={(await params).locale}>{children}</Shell>;
}
