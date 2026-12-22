# Install and get started

## Requirements

Nimp runs with Node.js 20.17 or later in the 20.x line, or Node.js 22.9 and
newer. Individual tools such as Vite can need a newer version. The npm package
ships native launchers for macOS and GNU/Linux on x64 and arm64, and uses Node
directly on Windows. Use a native build to run Goose YAML tasks.

## Install from npm

```sh
npm install --global @wesscope/nimp@0.1.0
nimp --version
nimp engine
```

The first command puts `nimp` on your Node global bin path. The engine command
shows your Nimp version, Node version, bundled npm version, and launcher.
It reports `libgoose` when running a supported native launcher and `node`
when running directly in Node.

## Install from the release archive

Download `nimp-0.1.0.tgz` and `checksums.txt` from the
[GitHub release](https://github.com/wess/nimp/releases/tag/v0.1.0).
On Linux run `sha256sum -c checksums.txt`. On macOS run
`shasum -a 256 -c checksums.txt`. Then use npm to install the archive offline.

```sh
npm install --global --offline --ignore-scripts ./nimp-0.1.0.tgz
nimp engine
```

The archive also runs directly after extraction.

```sh
tar -xzf nimp-0.1.0.tgz
node package/bin/nimp --help
```

## Use an existing project

Open the directory that contains `package.json`.

```sh
nimp install
nimp run build
nimp test
```

Use the scripts your project defines. If it already has a committed npm
lockfile, use `nimp install --immutable` for a clean CI install instead.
Keep your normal project `.npmrc` in place.

## Make a small package

```sh
mkdir example
cd example
nimp init -y
nimp add is-number
nimp why is-number
```

To scaffold a frontend, see [Web development](web.md). For a project with
several packages, see [Workspaces](workspaces.md).
