# Web development with Vite

Nimp can start Vite’s development server with hot module replacement, build
production files, and preview them. The commands use the Vite installed
in the project, including its config and plugins.

## Scaffold an app

Use a Node version supported by the
[Vite template](https://vite.dev/guide/#scaffolding-your-first-vite-project).

```sh
nimp create vite@latest my-app -- --template vanilla-ts --no-interactive
cd my-app
nimp install
nimp dev
```

The initializer uses Vite’s official templates. The dev server prints the
URL to open. Edit a file under `src/` to see how Vite updates the page.

## Add Vite to an existing app

```sh
nimp add -D vite
nimp dev --port 5174 --strictPort
```

Start from the app’s directory in a workspace so Nimp can resolve Vite
through that app’s dependencies. Vite options, including `--config`,
`--host`, `--mode`, and `--port`, pass through to Vite.

## Build and preview

```sh
nimp build --mode production
nimp preview --port 4173
```

Vite writes production files to `dist/` by default. Preview is for local
verification. Deploy the generated files to your hosting service.

Projects that run type checking or code generation before bundling can use
their existing `nimp run build` script. For all Vite options, use
`nimp build --help` in the app or read the
[Vite CLI reference](https://vite.dev/guide/cli).
