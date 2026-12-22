import { expect, jest, test } from "bun:test";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { CodeBlockContent } from "./code-block-content";
import { Background, components } from "./index";
import { githubUrl, UserSettings } from "./user-settings";
import { watchMessages } from "./watch-messages";
import { setWrapOff, wrapOffClass } from "./wrap";

const fence = "```";

function watchAndRender(document: Document) {
	return watchMessages(document, (blocks) => {
		for (const { element, source, language } of blocks)
			element.innerHTML = renderToStaticMarkup(createElement(CodeBlockContent, { source, language }));
	});
}

test("formats old paragraphs and hard breaks and preserves nearby content", () => {
	const html = [
		"<p><a href=\"/before\">Before</a></p>",
		`<p>${fence}ts</p><p>const value = "&lt;b&gt;&amp;";</p><p></p><p>  console.log(value);</p><p>${fence}</p>`,
		`<p>Text<br>${fence}sh<br>echo 'https://example.test'<br>${fence}<br><a href="/after">After</a></p>`,
		`<pre><code>${fence}sh\nnative\n${fence}</code></pre>`
	].join("");

	const { window } = new JSDOM(`<div class="msg-content">${html}</div>`);
	const { document } = window;
	const message = document.querySelector(".msg-content")!;
	const original = message.innerHTML;
	const native = message.querySelector("pre");
	const before = message.querySelector("a");
	const stop = watchAndRender(document);
	const blocks = message.querySelectorAll(".sharkord-fenced-code");

	expect(blocks.length).toBe(2);
	expect(blocks[0].querySelector("pre")?.textContent).toBe("const value = \"<b>&\";\n\n  console.log(value);");
	expect(blocks[1].querySelector("pre")?.textContent).toBe("echo 'https://example.test'");
	expect(blocks[0].querySelector(".hljs-keyword")?.textContent).toBe("const");
	expect(blocks[1].querySelector(".hljs-built_in")?.textContent).toBe("echo");
	expect(blocks[0].querySelector("b")).toBeNull();
	expect(message.querySelector(":scope > pre")).toBe(native);
	expect(native?.querySelector("button")).toBeNull();
	expect(message.querySelector("a")).toBe(before);
	expect(blocks[1].nextElementSibling?.querySelector("a")?.getAttribute("href")).toBe("/after");

	stop?.();
	expect(message.querySelector(".sharkord-fenced-code")).toBeNull();
	expect(message.innerHTML).toBe(original);
	window.close();
});

test("updates on edit and history insertion and restores after disconnect", async () => {
	const { window } = new JSDOM("<div class=\"msg-content\"><p>hello</p></div>");
	const { document } = window;
	const message = document.querySelector(".msg-content")!;
	const stop = watchAndRender(document);

	message.innerHTML = `<p>${fence}other\nraw\n${fence}</p>`;
	await Promise.resolve();
	expect(message.querySelector("pre")?.innerHTML).toBe("<code>raw</code>");

	const source = message.querySelector("[data-sharkord-fenced-code-source]")!;

	source.firstChild!.nodeValue = `${fence}sh\necho updated\n${fence}`;
	await Promise.resolve();
	expect(message.querySelectorAll("pre").length).toBe(1);
	expect(message.querySelector(".hljs-built_in")?.textContent).toBe("echo");
	expect(message.querySelector("pre")?.textContent).toBe("echo updated");

	document.body.insertAdjacentHTML("beforeend", `<section><div class="msg-content"><p>${fence}<br>old<br>${fence}</p></div></section>`);
	await Promise.resolve();
	expect(document.querySelector("section pre")?.textContent).toBe("old");

	message.remove();
	await Promise.resolve();
	expect(message.querySelector("pre")).toBeNull();

	stop?.();
	expect(document.querySelector("pre")).toBeNull();
	expect(document.querySelector("style")).toBeNull();
	window.close();
});

test("does not cross native blocks or consume incomplete fences", () => {
	const html = `<div class="msg-content"><p>${fence}ts</p><pre><code>native</code></pre><p>${fence}</p></div>`;
	const { window } = new JSDOM(html);
	const { document } = window;
	const stop = watchAndRender(document);

	expect(document.body.innerHTML).toBe(html);
	stop?.();
	window.close();
});

test("highlights JavaScript and other languages by their fence aliases", () => {
	const html = `<div class="msg-content"><p>${fence}js<br>const value = 2;<br>${fence}</p><p>${fence}py<br>def greet():<br>    pass<br>${fence}</p></div>`;
	const { window } = new JSDOM(html);
	const stop = watchAndRender(window.document);
	const blocks = window.document.querySelectorAll("pre");

	expect(blocks.length).toBe(2);
	expect(blocks[0].querySelector(".hljs-keyword")?.textContent).toBe("const");
	expect(blocks[1].querySelector(".hljs-keyword")?.textContent).toBe("def");
	stop?.();
	window.close();
});

test("keeps prose between two blocks in the same paragraph", () => {
	const lines = ["Before", `${fence}ts`, "let value = 2;", fence, "<em>Between</em>", fence, "plain", fence, "After"];
	const { window } = new JSDOM(`<div class="msg-content"><p>${lines.join("<br>")}</p></div>`);
	const { document } = window;
	const stop = watchAndRender(document);
	const visible = [...document.querySelectorAll(".msg-content > :not([data-sharkord-fenced-code-source])")];

	expect(visible.map((node) =>
		node.textContent)).toEqual(["Before", "let value = 2;", "Between", "plain", "After"]);
	expect(visible[2].querySelector("em")?.textContent).toBe("Between");
	expect(visible[3].querySelector("code span")).toBeNull();
	stop?.();
	window.close();
});

test("keeps Sharkord's message hover while the pointer is on a code block", () => {
	const html = `<div data-message-id="1"><p>before</p><div class="msg-content"><p>${fence}ts<br>let value = 1;<br>${fence}</p></div></div>`;
	const { window } = new JSDOM(html);
	const stop = watchAndRender(window.document);
	const message = window.document.querySelector("[data-message-id]")!;
	const code = window.document.querySelector(".sharkord-fenced-code")!;
	const before = message.querySelector("p")!;
	let hovered = 0;
	let left = 0;

	message.addEventListener("mouseover", () => {
		hovered += 1;
	});
	message.addEventListener("mouseout", () => {
		left += 1;
	});

	code.dispatchEvent(new window.MouseEvent("mouseenter", { bubbles: false }));
	expect(hovered).toBe(1);

	before.dispatchEvent(new window.MouseEvent("mouseout", { bubbles: true, relatedTarget: code }));
	expect(left).toBe(0);

	code.dispatchEvent(new window.MouseEvent("mouseout", { bubbles: true, relatedTarget: window.document.body }));
	expect(left).toBe(1);
	stop?.();
	window.close();
});

test("the React portal copies the original code and restores the message on unmount", async () => {
	const source = "echo portal\n  echo again";
	const html = `<div class="msg-content"><p>${fence}sh<br>${source}<br>${fence}</p></div>`;
	const { window } = new JSDOM(`<div id="plugin"></div>${html}`);
	const { document } = window;
	const previous = { window: globalThis.window, document: globalThis.document };
	const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
	let copied: string | undefined;
	let denyCopy = false;

	Object.assign(globalThis, { window, document, IS_REACT_ACT_ENVIRONMENT: true });
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: {
			writeText: async (text: string) => {
				if (denyCopy)
					throw new Error("Clipboard access denied");

				copied = text;
			}
		}
	});

	const root = createRoot(document.querySelector("#plugin")!);

	try {
		await act(async () =>
			root.render(createElement(Background)));
		expect(document.querySelector("pre code .hljs-built_in")?.textContent).toBe("echo");
		expect(document.querySelectorAll("pre").length).toBe(1);

		const button = document.querySelector<HTMLButtonElement>("button[aria-label='Copy code']")!;

		jest.useFakeTimers();

		await act(async () =>
			button.click());
		expect(copied).toBe(source);
		expect(button.querySelector(".lucide-check")).not.toBeNull();

		await act(async () =>
			button.click());
		await act(async () => {
			jest.advanceTimersByTime(999);
		});
		expect(button.querySelector(".lucide-check")).not.toBeNull();

		await act(async () => {
			jest.advanceTimersByTime(1);
		});
		expect(button.querySelector(".lucide-copy")).not.toBeNull();

		denyCopy = true;
		await act(async () =>
			button.click());
		expect(button.querySelector(".lucide-copy")).not.toBeNull();
	} finally {
		await act(async () =>
			root.unmount());
		expect(document.querySelector(".msg-content")?.outerHTML).toBe(html);

		jest.useRealTimers();

		if (clipboard)
			Object.defineProperty(navigator, "clipboard", clipboard);
		else
			Reflect.deleteProperty(navigator, "clipboard");

		Object.assign(globalThis, { ...previous, IS_REACT_ACT_ENVIRONMENT: undefined });
		window.close();
	}
});

test("wraps lines until the user setting turns wrapping off", () => {
	const html = `<div class="msg-content"><p>${fence}ts<br>const value = 1;<br>${fence}</p></div>`;
	const { window } = new JSDOM(html);
	const stop = watchAndRender(window.document);

	expect(components.user_settings).toEqual([UserSettings]);
	expect(githubUrl).toBe("https://github.com/TheSainEyereg/sharkord-codeblocks");
	expect(window.document.documentElement.classList.contains(wrapOffClass)).toBe(false);

	setWrapOff(true, window.document.documentElement);
	expect(window.document.documentElement.classList.contains(wrapOffClass)).toBe(true);

	stop?.();
	setWrapOff(false, window.document.documentElement);
	window.close();
});
