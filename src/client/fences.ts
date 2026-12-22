export function findFences(lines: string[]) {
	const fences: { start: number; end: number; language: string; code: string }[] = [];
	let opening: { index: number; size: number; language: string } | undefined;

	for (const [index, line] of lines.entries()) {
		if (!opening) {
			const match = /^ {0,3}(`{3,})[ \t]*([^\s`]*)[ \t]*$/.exec(line);

			if (match)
				opening = { index, size: match[1].length, language: match[2].toLowerCase() };

			continue;
		}

		const closing = /^ {0,3}(`{3,})[ \t]*$/.exec(line);

		if (closing && closing[1].length >= opening.size) {
			fences.push({
				start: opening.index,
				end: index,
				language: opening.language,
				code: lines.slice(opening.index + 1, index).join("\n")
			});
			opening = undefined;
		}
	}

	return fences;
}
