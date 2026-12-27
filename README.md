# vue-hoverboard

Every surface above your page, for Vue and Nuxt: modals, panels, banners, menus. Headless, typed, and `open()`
returns a promise with the answer.

In development: there is nothing to install yet.

## Development

```bash
pnpm install
```

The playground is a Nuxt app with UnoCSS that shows what the package can do:

```bash
pnpm playground
```

The package needs no library for its dialogs, and it works with the one you have. The second playground shows that with
[`reka-ui`](https://reka-ui.com). It is a Nuxt app over the first one as a layer, and replaces two components:

```bash
pnpm playground:reka-ui
```

The rules for changes are in [`AGENTS.md`](AGENTS.md).
