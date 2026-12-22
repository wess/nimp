# Nimp

Nimp is an npm-compatible package manager for Node.js. The native launcher
uses **libgoose** for command dispatch and YAML tasks. The Node.js engine
runs npm's pinned command modules in-process, so package installs, lockfiles,
registries, and lifecycle scripts use the same implementation as npm. Nimp
also adds workspace selectors, frozen installs, and an isolated install mode.

[Project site and manual](https://wess.io/nimp/) · [npm package](https://www.npmjs.com/package/@wesscope/nimp) · [GitHub releases](https://github.com/wess/nimp/releases)

[Follow the Nimp tutorial on Goose](https://wess.io/goose/docs/library/nimp/)
to build a Node workspace, use Nimp's Goose tasks, and add a command to the CLI.

## Install

Nimp requires Node.js 20.17 or later in the 20.x line, or Node.js 22.9 and newer.

```sh
npm install --global @wesscope/nimp@0.1.0
nimp --version
nimp engine
```

For an offline installation, download the standalone archive from the
[release](https://github.com/wess/nimp/releases/tag/v0.1.0).

```sh
npm install --global --offline --ignore-scripts ./nimp-0.1.0.tgz
```

The release archive contains native Goose launchers for x64 and arm64 on
GNU/Linux and macOS. Windows uses the same package engine directly from Node.js.
See the [installation guide](https://wess.io/nimp/docs/start.html) for checksums
and running straight from the archive.

## Use it in a project

```sh
nimp init -y
nimp add typescript -D
nimp exec -- tsc --version
nimp run build
nimp why typescript
nimp install --immutable
```

Use your existing `package.json`, `package-lock.json`, `npm-shrinkwrap.json`,
and `.npmrc`. Commands such as `install`, `ci`, `update`, `dedupe`, `audit`,
`pack`, `publish`, `login`, and `exec` use the bundled npm command engine.
Run `nimp help commands` for its command list and `nimp help <command>` for usage.
For legacy package scripts, Nimp puts bundled `npm` and `npx` shims on the
child process's PATH.

| Feature | Command |
| --- | --- |
| Immutable install | `nimp install --immutable` or `--frozen-lockfile` |
| Offline, immutable install | `nimp install --immutable --offline` |
| Linked dependency layout | `nimp install --isolated` |
| Recursive workspace scripts | `nimp -r run build` |
| Yarn-style workspace scripts | `nimp workspaces foreach run build` |
| pnpm-style workspace selection | `nimp --filter '@app/*' run test` |
| Temporary package execution | `nimp dlx create-vite my-app` |
| Why a package is installed | `nimp why react` |

Immutable installs check manifest declarations against the lockfile and then
use the engine's clean-install path. Offline mode uses the npm cache. Isolated
mode uses the engine's experimental linked layout under `node_modules/.store`.
The main lockfile remains npm-compatible.

Use npm-compatible version ranges for workspace dependencies. Workspace
selectors accept exact names, globs, and relative paths. Append
`...` to include dependency workspaces, or prepend it to include dependents.
Use `^...` or `...^` to leave out the workspace that started the selection.
A leading `!` excludes a selection. Script commands run selected workspaces
in dependency order. Quote globs and exclusions so your shell passes them to
Nimp.

```sh
nimp --filter 'app...' run build
nimp --filter '...core' --filter '!docs' run test
nimp --filter './packages/web' add zod
```

## Develop and build with Vite

Scaffold a project with the official Vite templates, then install with Nimp.

```sh
nimp create vite@latest my-app -- --template vanilla-ts --no-interactive
cd my-app
nimp install
nimp dev
```

`nimp dev` starts Vite's development server with hot module replacement. Run
the production build and preview it with:

```sh
nimp build
nimp preview --port 4173
```

These commands run the Vite installed in your project and forward its options.
Your Vite config, plugins, and Node version requirements apply. Run them from
the app's directory in a workspace. Use `nimp run build` to run your own build
script, including any type-checking steps it defines. For an existing project,
install Vite with `nimp add -D vite`. See the [Vite CLI reference](https://vite.dev/guide/cli).

## Run source files and tests

Run a file with Node.js directly, or restart it when its sources change.
Arguments after the filename go to the program.

```sh
nimp run --file ./scripts/report.mjs --json
nimp run --file --watch ./server.mjs
nimp test --node
nimp test --node --watch tests/report.test.mjs
```

`nimp test --node` uses the built-in Node test runner. Direct file execution
uses the [TypeScript support in your version of Node](https://nodejs.org/api/typescript.html).
Use `nimp run <script>` and `nimp test` for `package.json` scripts.

## Goose tasks alongside package scripts

With the native launcher, put project chores in `nimp.yaml` and use
`nimp task` to run them through libgoose.

```yaml
tasks:
  check: "nimp -r run test --if-present"
  verify: "nimp install --immutable"
```

`nimp task check` runs the YAML task. `nimp run check` looks up a script in
`package.json`. This keeps Goose tasks available alongside regular Node scripts.

## Build from source

```sh
git clone https://github.com/wess/nimp.git
cd nimp
npm ci --ignore-scripts
asdf plugin add goose https://github.com/wess/goose.git
asdf install goose
./scripts/build
./bin/nimp engine
./bin/nimp ci --offline --ignore-scripts
./bin/nimp task check
```

The one-time source bootstrap can use npm or an extracted Nimp archive.
Afterward Nimp can reinstall its own dependencies. If you don't use asdf,
`scripts/fetchgoose <prefix>` downloads and verifies the pinned Goose bundle.
Set `GOOSE_PREFIX` to the installation root containing the headers and
`libgoose.a`, and set `GOOSE_BIN` to its executable when it isn't on PATH.

Goose builds `src/main.c` using `goose.yaml`. The launcher enters the registered
package command through libgoose, then hands off to Node. The engine is pinned
to an exact version to keep command behavior and its internal integration
consistent. The offline distribution is generated with `./scripts/pack`.

The integration tests use a local HTTP registry and block subprocess calls to
an external npm executable. They cover package installation, peers, lockfiles,
workspace order and selection, scripts, `dlx`, isolated layout, publishing to
the local fixture, and installing the bundled distribution offline.
