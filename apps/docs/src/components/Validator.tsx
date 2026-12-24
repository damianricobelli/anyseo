import { validate } from "@anyseo/core/check";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const SAMPLES = {
	"A product with no offer": { "@context": "https://schema.org", "@type": "Product", name: "The Oak chair" },
	"A good product": {
		"@context": "https://schema.org",
		"@type": "Product",
		name: "The Oak chair",
		offers: { "@type": "Offer", price: 290, priceCurrency: "USD" },
	},
	"An event with no place": {
		"@context": "https://schema.org",
		"@type": "Event",
		name: "Open workshop",
		startDate: "2027-03-01",
	},
};
const print = (value: unknown) => JSON.stringify(value, null, 2);

/** The rules of `anyseo check` for structured data, on whatever you paste. */
export default function Validator() {
	const [text, setText] = useState(print(SAMPLES["A product with no offer"]));
	let missing: string[] | undefined;
	try {
		missing = validate(JSON.parse(text)).map(String);
	} catch {
		missing = undefined;
	}
	return (
		<div className="overflow-hidden rounded-xl border bg-card">
			<div className="flex flex-wrap gap-2 border-b p-3">
				{Object.entries(SAMPLES).map(([name, sample]) => (
					<Button key={name} variant="outline" size="sm" onClick={() => setText(print(sample))}>
						{name}
					</Button>
				))}
			</div>
			<Textarea
				aria-label="JSON-LD to check"
				spellCheck={false}
				value={text}
				onChange={(event) => setText(event.target.value)}
				className="min-h-52 rounded-none border-0 bg-transparent p-4 font-mono text-[0.84rem] shadow-none focus-visible:ring-inset md:text-[0.84rem] dark:bg-transparent"
			/>
			<div
				role="status"
				className={
					missing?.length === 0
						? "border-t bg-url-soft px-4 py-3 text-url"
						: "border-t bg-miss-soft px-4 py-3 text-miss"
				}
			>
				{!missing
					? "It is not valid JSON."
					: missing.length
						? `Google needs: ${missing.join(", ")}`
						: "It has what Google requires."}
			</div>
		</div>
	);
}
