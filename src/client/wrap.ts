export const wrapOffClass = "sharkord-codeblocks-nowrap";

const key = "sharkord-codeblocks:nowrap";

export function wrapOff() {
	try {
		return localStorage.getItem(key) === "1";
	} catch {
		return false;
	}
}

export function setWrapOff(off: boolean, root: HTMLElement) {
	root.classList.toggle(wrapOffClass, off);

	try {
		if (off)
			localStorage.setItem(key, "1");
		else
			localStorage.removeItem(key);
	} catch {
		return;
	}
}
