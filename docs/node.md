# Source files and tests

Use the Node runtime already running Nimp to execute files and run tests.
These commands work from a project or a directory with loose scripts.

## Run a file

```sh
nimp run --file ./scripts/report.mjs --json
nimp run --file --watch ./server.mjs
```

The filename and everything after it go to Node as the entry file and
program arguments. Put `--watch` before the filename to restart on changes
to the file or its imports. Stop the watcher with Ctrl+C.

Use the syntax your Node version supports. Node 22.18+ and modern Node
releases can strip erasable TypeScript syntax, so a file such as
`report.mts` can run directly. For JSX, TSX, or TypeScript features that
need transformation, use a project tool such as Vite or tsx. See
[Node’s TypeScript reference](https://nodejs.org/api/typescript.html).

## Run tests

Write tests with Node’s `node:test` module.

```js
import { strictEqual } from 'node:assert'
import { test } from 'node:test'

test('calculates the total', () => {
  strictEqual(2 + 3, 5)
})
```

Save it as `total.test.mjs`, then run:

```sh
nimp test --node
nimp test --node --watch total.test.mjs
```

`--node` selects Node’s built-in test runner. Paths and supported Node test
options are forwarded. With no path, Node discovers tests in the current
project. Use `nimp test` to run the project's ordinary `package.json` test
script and `nimp run <script>` for other package scripts. See the
[Node test runner reference](https://nodejs.org/api/test.html).
