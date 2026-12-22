import { findFences } from "./fences";

export const hiddenSource = "data-sharkord-fenced-code-source";

type CreateBlock = (source: string, language: string) => HTMLElement;

function readLines(paragraph: HTMLElement) {
	const document = paragraph.ownerDocument;
	const range = document.createRange();
	const lines: DocumentFragment[] = [];

	range.setStart(paragraph, 0);

	// 5 = SHOW_ELEMENT | SHOW_TEXT. A line break can be a tag or literal text.
	const walker = document.createTreeWalker(paragraph, 5);

	for (let node = walker.nextNode(); node; node = walker.nextNode())
		if (node.nodeName === "BR") {
			range.setEndBefore(node);
			lines.push(range.cloneContents());
			range.setStartAfter(node);
		} else if (node.nodeType === 3) {
			const text = node.textContent ?? "";

			for (let index = text.indexOf("\n"); index !== -1; index = text.indexOf("\n", index + 1)) {
				range.setEnd(node, index);
				lines.push(range.cloneContents());
				range.setStart(node, index + 1);
			}
		}

	range.setEnd(paragraph, paragraph.childNodes.length);
	lines.push(range.cloneContents());

	// A lone <br> is an editor placeholder for one empty paragraph.
	return paragraph.firstChild?.nodeName === "BR" && paragraph.childNodes.length === 1
		? lines.slice(0, 1)
		: lines;
}

function planParagraphs(paragraphs: HTMLElement[], replacements: Map<HTMLElement, Node[]>, createBlock: CreateBlock) {
	const lines = paragraphs.flatMap((source) =>
		readLines(source).map((fragment) =>
			({ source, fragment })));

	const fences = findFences(lines.map(({ fragment }) =>
		fragment.textContent ?? ""));

	const byStart = new Map(fences.map((fence) =>
		[fence.start, fence]));

	for (const { start, end } of fences)
		for (let index = start; index <= end; index++)
			replacements.set(lines[index].source, []);

	let paragraph: HTMLElement | undefined;
	let previousSource: HTMLElement | undefined;

	for (let index = 0; index < lines.length; index++) {
		const { source, fragment } = lines[index];
		const nodes = replacements.get(source);
		const fence = byStart.get(index);

		if (previousSource !== source)
			paragraph = undefined;

		previousSource = source;

		if (!nodes)
			continue;

		if (fence) {
			nodes.push(createBlock(fence.code, fence.language));
			index = fence.end;
			paragraph = undefined;
			continue;
		}

		if (!paragraph) {
			paragraph = source.ownerDocument.createElement("p");
			nodes.push(paragraph);
		} else
			paragraph.append(source.ownerDocument.createElement("br"));

		paragraph.append(fragment);
	}
}

export function renderMessage(message: HTMLElement, owned: WeakSet<Node>, createBlock: CreateBlock) {
	if (!message.textContent?.includes("```"))
		return;

	const replacements = new Map<HTMLElement, Node[]>();
	let paragraphs: HTMLElement[] = [];

	for (const child of message.children)
		// Avoid cloning React-controlled chips and never cross a native code block.
		if (child.tagName === "P" && !child.querySelector("button, [role], [contenteditable], [data-type], img"))
			paragraphs.push(child as HTMLElement);
		else {
			planParagraphs(paragraphs, replacements, createBlock);
			paragraphs = [];
		}

	planParagraphs(paragraphs, replacements, createBlock);

	if (replacements.size === 0)
		return;

	for (const [source, nodes] of replacements) {
		for (const node of nodes)
			owned.add(node);

		source.before(...nodes);
		source.setAttribute(hiddenSource, "");
	}

	return () => {
		for (const [source, nodes] of replacements) {
			source.removeAttribute(hiddenSource);

			for (const node of nodes)
				node.parentNode?.removeChild(node);
		}
	};
}
