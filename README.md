# Code Blocks for Sharkord

A plugin for Markdown code blocks in Sharkord chat. Target: Sharkord v0.0.35 (SDK v3).

## Usage

Put the opening and closing fences on their own lines:

````text
```ts
const greeting: string = "Hello, Sharkord!";
```
````

The language after the opening backticks selects syntax highlighting. Leave it out for plain code. If Sharkord turns the backticks into a native code block while you type, paste the whole example instead.

## Build and install

You need Bun 1.4.5 and Git 2.49 or later (`git clone --revision`).

```sh
bun run setup
bun run build
```

The package is in `dist/`. To build straight into a test server's plugins directory, set `SHARKORD_PLUGINS_PATH` before running `bun run build`. Use `bun run dev` to rebuild on changes.

Enable plugins on the server, then enable Code Blocks. Members need the `USE_PLUGINS` permission.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, checks, and what to include in a bug report.
