import { createElement, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CodeBlockContent } from "./code-block-content";
import { UserSettings } from "./user-settings";
import { type CodeBlockTarget, watchMessages } from "./watch-messages";

export function Background() {
	const [blocks, setBlocks] = useState<CodeBlockTarget[]>([]);

	useEffect(() => {
		let active = true;

		const stop = watchMessages(document, (next) => {
			queueMicrotask(() => {
				if (active)
					setBlocks(next);
			});
		});

		return () => {
			active = false;
			stop?.();
		};
	}, []);

	return blocks.map(({ id, element, source, language }) =>
		createPortal(createElement(CodeBlockContent, { source, language }), element, id));
}

export const components = {
	user_settings: [UserSettings]
};
