import { all, createLowlight } from "lowlight";
import type { ReactNode } from "react";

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

export function CodeBlockContent({ source, language }: { source: string; language: string }) {
	const tokens = highlight(source, language);

	return <code>{tokens ? tokens.map(renderToken) : source}</code>;
}
