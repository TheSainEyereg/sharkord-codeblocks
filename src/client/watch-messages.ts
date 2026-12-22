import styles from "./public/codeblocks.css" with { type: "text" };
import { renderMessage } from "./render-message";
import { wrapOff, wrapOffClass } from "./wrap";

const selector = ".msg-content";
const messageSelector = "[data-message-id]";

export type CodeBlockTarget = {
	id: number;
	element: HTMLElement;
	source: string;
	language: string;
};

function keepMessageHover(element: HTMLElement) {
	element.addEventListener("mouseenter", () => {
		const message = element.closest(messageSelector);
		const MouseEvent = element.ownerDocument.defaultView?.MouseEvent;

		if (!message || !MouseEvent)
			return;

		message.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
	});
}

export function watchMessages(document: Document, showBlocks: (blocks: CodeBlockTarget[]) => void) {
	const view = document.defaultView;

	if (!view)
		return;

	const { Element, HTMLElement, Node, MutationObserver } = view;
	const style = document.createElement("style");
	const owned = new WeakSet<Node>();
	const rendered = new Map<HTMLElement, { restore: () => void; blocks: CodeBlockTarget[] }>();
	let nextId = 0;

	style.textContent = styles;
	document.head.append(style);
	document.documentElement.classList.toggle(wrapOffClass, wrapOff());

	function render(message: HTMLElement) {
		rendered.get(message)?.restore();
		rendered.delete(message);

		if (!message.isConnected)
			return;

		const blocks: CodeBlockTarget[] = [];

		const restore = renderMessage(message, owned, (source, language) => {
			const element = document.createElement("div");

			element.className = "sharkord-fenced-code";
			keepMessageHover(element);
			blocks.push({ id: nextId++, element, source, language });

			return element;
		});

		if (restore)
			rendered.set(message, { restore, blocks });
	}

	function publish() {
		showBlocks([...rendered.values()].flatMap(({ blocks }) =>
			blocks));
	}

	for (const message of document.querySelectorAll<HTMLElement>(selector))
		render(message);

	publish();

	const observer = new MutationObserver((mutations) => {
		const changed = new Set<HTMLElement>();

		for (const mutation of mutations) {
			const nodes = [...mutation.addedNodes, ...mutation.removedNodes];

			if (nodes.length && nodes.every((node) =>
				owned.has(node)))
				continue;

			const { target } = mutation;
			const element = target.nodeType === 1 ? target as Element : target.parentElement;
			const codeBlock = element?.closest(".sharkord-fenced-code");

			// React changes the contents of our portals; those are not chat edits.
			if (codeBlock && owned.has(codeBlock))
				continue;

			const message = element?.closest<HTMLElement>(selector);

			if (message)
				changed.add(message);

			for (const node of mutation.addedNodes) {
				if (!(node instanceof HTMLElement) || owned.has(node))
					continue;

				if (node.matches(selector))
					changed.add(node);

				for (const nested of node.querySelectorAll<HTMLElement>(selector))
					changed.add(nested);
			}
		}

		for (const message of rendered.keys())
			if (!message.isConnected)
				changed.add(message);

		for (const message of changed)
			render(message);

		if (changed.size)
			publish();
	});

	function keepHover(event: MouseEvent) {
		const to = event.relatedTarget;

		if (!(to instanceof Element))
			return;

		const from = event.target;
		const codeBlock = to.closest(".sharkord-fenced-code");

		if (!codeBlock || !owned.has(codeBlock) || !(from instanceof Node) || codeBlock.contains(from))
			return;

		const message = codeBlock.closest(messageSelector);

		if (message?.contains(from))
			event.stopPropagation();
	}

	observer.observe(document.body, { childList: true, subtree: true, characterData: true });
	document.addEventListener("mouseout", keepHover, true);

	return () => {
		observer.disconnect();
		document.removeEventListener("mouseout", keepHover, true);

		for (const { restore } of rendered.values())
			restore();

		style.remove();
		document.documentElement.classList.remove(wrapOffClass);
	};
}
