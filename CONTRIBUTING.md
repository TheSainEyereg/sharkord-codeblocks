# Contributing

Use English for issues, pull requests, comments, and user-facing documentation. Small changes and minimal reproduction examples are welcome.

## Development

Use Bun 1.4.5 and Git 2.49 or later. Run these commands from the repository root:

```sh
bun run setup
bun run lint
bun run check
bun run test
bun run build
```

`setup` fetches the pinned Sharkord SDK and plugin builder into the ignored `.repos/` directory and links `@sharkord/plugin-sdk` and `@sharkord/ui`. `check` checks TypeScript separately from the build. `test` runs the server startup and client rendering tests. Keep generated builds in `dist/` out of commits.

## Where to start

- `src/server/index.ts` enables the plugin's client module.
- `src/client/fences.ts` finds closed Markdown fences.
- `src/client/render-message.ts` renders the matching paragraphs without changing stored messages. `watch-messages.ts` handles new and edited messages and cleans up when disabled.
- `src/client/code-block-content.tsx` renders highlighted code with React. `src/client/index.ts` mounts it in the prepared blocks using portals and exports the user settings tab.
- `src/client/watch-messages.test.ts` exercises rendering and cleanup with a simulated browser DOM.

For rendering changes, also try a test Sharkord v0.0.35 server. As a member with `USE_PLUGINS`, check that an old message with a `ts` or `sh` fence renders, that nearby text and links still work, and that disabling the plugin restores the original text. Include a native Sharkord code block to confirm it is left alone.

When reporting a problem, include your Sharkord version, whether you typed or pasted the fence, whether the message was new or loaded from history, and a minimal message that reproduces the issue. Remove any private chat content before sharing.
