# Build and package from source

On macOS or GNU/Linux, use a C compiler, Node, and Goose 0.2.0 with the
matching headers and static library. The checkout pins Goose in
`.tool-versions`.

```sh
git clone https://github.com/wess/nimp.git
cd nimp
asdf plugin add goose https://github.com/wess/goose.git
asdf install goose
npm ci --ignore-scripts --no-audit --no-fund
./scripts/build
./bin/nimp engine
```

Register the asdf plugin once. With an existing Nimp installation,
`nimp ci --ignore-scripts --no-audit --no-fund` can install the
checkout’s dependencies. Windows can run `node bin/nimp engine`
after installing the Node dependencies.

## Use Goose outside asdf

Point `GOOSE_PREFIX` at the installation that contains
`include/goose/goose.h` and `lib/libgoose.a`. Use `GOOSE_BIN`
when the matching Goose binary is outside your path.
The fetch script can download the pinned release and verify its checksum.

```sh
./scripts/fetchgoose "$PWD/build/goose"
GOOSE_PREFIX="$PWD/build/goose" \
  GOOSE_BIN="$PWD/build/goose/bin/goose" ./scripts/build
```

## Test and package

```sh
node --test tests/cli.test.js
mkdir -p build/dist
node bin/nimp pack --ignore-scripts --pack-destination build/dist
```

The functional tests exercise a local registry, lockfiles, workspace
selection, native tasks, direct Node and Vite dispatch, and offline
installation of the bundled archive.

GitHub Actions builds and tests each supported target. The release archive
collects the four native launchers and the bundled npm engine into one
tarball, with a SHA-256 checksum alongside it. Find the distribution under
[Releases](https://github.com/wess/nimp/releases).

To preview the documentation locally, build it with Bun and serve
`build/site` with a static file server.

```sh
bun site/build.ts
python3 -m http.server 4321 --bind 127.0.0.1 --directory build/site
```
