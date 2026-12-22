import { all, createLowlight } from "lowlight";
import { Check, Copy } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

const highlighter = createLowlight(all);

type Token = ReturnType<typeof highlighter.highlight>["children"][number];

function renderToken(token: Token, key: number): ReactNode {
	if (token.type === "text")
		return token.value;

	if (token.type !== "element")
		return null;

	const classes = token.properties.className;

	return (
		<span key={key} className={Array.isArray(classes) ? classes.join(" ") : undefined}>
			{token.children.map(renderToken)}
		</span>
	);
}

function highlight(source: string, language: string) {
	if (!highlighter.registered(language))
		return;

	try {
		return highlighter.highlight(language, source).children;
	} catch {
		return undefined;
	}
}

function CopyButton({ source }: { source: string }) {
	const [copied, setCopied] = useState(false);
	const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	useEffect(() =>
		() =>
			clearTimeout(timerRef.current), []);

	async function copy() {
		try {
			await navigator.clipboard.writeText(source);
		} catch {
			return;
		}

		clearTimeout(timerRef.current);
		setCopied(true);
		timerRef.current = setTimeout(() =>
			setCopied(false), 1000);
	}

	const Icon = copied ? Check : Copy;

	return (
		<button type="button" aria-label="Copy code" onClick={copy}>
			<Icon aria-hidden="true" size={16} />
		</button>
	);
}

export function CodeBlockContent({ source, language }: { source: string; language: string }) {
	const tokens = highlight(source, language);

	return (
		<>
			<CopyButton source={source} />
			<pre><code>{tokens ? tokens.map(renderToken) : source}</code></pre>
		</>
	);
}
