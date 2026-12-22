# Code Blocks for Sharkord

A plugin for Markdown code blocks in Sharkord chat. Target: Sharkord v0.0.35 (SDK v3).

## Local development

You need Bun 1.4.5 and Git 2.49 or later (`git clone --revision`).

```sh
bun run setup
bun run check
bun run test
bun run build
```

`bun run setup` installs dependencies and fetches the pinned SDK and plugin builder into `.repos/`. The build writes the plugin package to `dist/`.

To install on a test server, set `SHARKORD_PLUGINS_PATH` to its plugins directory before running `bun run build`. Use `bun run dev` to rebuild on changes. Enable plugins on the server, then enable Code Blocks. Use a test account with the `USE_PLUGINS` permission.
