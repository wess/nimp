# Nimp

Nimp is an npm-compatible package manager for Node.js. The native launcher
uses **libgoose** for command dispatch and YAML tasks. The Node.js engine
runs npm's pinned command modules in-process, so package installs, lockfiles,
registries, and lifecycle scripts use the same implementation as npm. Nimp
also adds workspace selectors, frozen installs, and an isolated install mode.

[Follow the Nimp tutorial](https://wess.io/goose/docs/library/nimp/) to build a
Node workspace, use Nimp's Goose tasks, and add a command to the CLI.

## Run it

Nimp requires Node.js 20.17 or later in the 20.x line, or Node.js 22.9 and newer.
Download the archive for your platform from a [successful CI run](https://github.com/wess/nimp/actions/workflows/ci.yml)
and extract it. The archive includes its Node dependencies. You can start it
with Node alone.

```sh
tar -xzf nimp-0.1.0.tgz
node package/bin/nimp --help
```

To put `nimp` on your PATH, the extracted CLI can install its own archive
using Node's normal global-bin layout.

```sh
node package/bin/nimp install --global --offline ./nimp-0.1.0.tgz
nimp engine
```

On macOS and Linux, the matching archive includes a native Goose launcher.
The Windows archive uses the same package engine directly from Node.js.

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
