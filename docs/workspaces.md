# Workspaces

Declare packages in the root `package.json`.

```json
{
  "name": "example",
  "private": true,
  "workspaces": ["packages/*"]
}
```

Give each package its own manifest and a unique name. Use an npm-compatible
version range for dependencies between workspaces. For example,
`"@example/core": "^1.0.0"` can link to the local `@example/core`
workspace when its version satisfies that range. Run `nimp install` from
the root to update the shared lockfile and links.

## Run package scripts

```sh
nimp -r run test
nimp workspaces foreach run build
nimp --filter '@example/app...' test
nimp --filter './packages/web' add zod
```

`-r` and `--recursive` select all workspaces. `--filter` and `-F` select
a subset in the npm engine. Repeat a filter to combine selections. Run
selected scripts from dependency workspaces before the workspaces that
depend on them. The root package’s scripts run with the ordinary
`nimp run <script>` command.

## Selectors

| Selector | Selection |
| --- | --- |
| `@example/app` | Package name. A unique short name also works. |
| `@example/*` | Names that match the glob. |
| `./packages/web` | Root-relative workspace path. |
| `@example/app...` | The app and its workspace dependencies. |
| `...@example/core` | The core package and its dependents. |
| `@example/app^...` | The app’s workspace dependencies. |
| `...^@example/core` | The core package’s dependents. |
| `!@example/docs` | Exclude the docs workspace from the selection. |

Quote globs and exclusions to pass them through your shell. With only
exclusions, Nimp starts with all workspaces and subtracts the matches.
An empty selection fails with an error.

```sh
nimp --filter '...@example/core' --filter '!@example/docs' run test
```

For a complete two-package exercise that installs a real dependency and
verifies the order, see
[Build a Node workspace with Nimp](https://wess.io/goose/docs/library/nimp/workspace.html).
