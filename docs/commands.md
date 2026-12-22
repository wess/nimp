# Command reference

Run `nimp help` for an overview, `nimp help commands` for the full npm
command list, and `nimp help <command>` for a bundled npm command.

## Packages

| Command | Behavior |
| --- | --- |
| `nimp init -y` | Create a package manifest. |
| `nimp install [package...]` | Install dependencies or add named packages. |
| `nimp add <package>` | Add a dependency. Use `-D` for development dependencies. |
| `nimp ci` | Clean install from the npm lockfile. |
| `nimp install --immutable` | Check manifest declarations and perform a frozen install. |
| `nimp install --offline` | Resolve and install using the local npm cache. |
| `nimp install --isolated` | Install using the linked store layout. |
| `nimp remove <package>` | Remove a dependency. |
| `nimp update [package...]` | Update installed dependencies within allowed ranges. |
| `nimp outdated` | List current, wanted, and latest versions. |
| `nimp why <package>` | Explain where a dependency came from. |
| `nimp exec -- <binary> [args]` | Run a package binary. |
| `nimp dlx <package> [args]` | Run a temporary package executable with automatic install confirmation. |
| `nimp pack [--dry-run]` | Create or inspect a package tarball. |
| `nimp publish [archive]` | Publish the project or tarball. |
| `nimp login`, `nimp whoami` | Authenticate to a registry or check your identity. |

Registry commands use npm config. For a temporary tool that takes one of
Nimp’s own flag names, put `--` before the package in the `dlx` command.

## Scripts and development

| Command | Behavior |
| --- | --- |
| `nimp run <script> [-- <args>]` | Run a package script. |
| `nimp -r run <script>` | Run selected workspace scripts in dependency order. |
| `nimp workspaces foreach run <script>` | Run a workspace script across packages. |
| `nimp --filter <selector> <command>` | Pass a workspace selection to the npm engine. |
| `nimp run --file [--watch] <file> [args]` | Run a source file directly with Node. |
| `nimp test --node [--watch] [files]` | Run the built-in Node test runner. |
| `nimp dev [options]` | Start the project’s Vite development server. |
| `nimp build [options]` | Build the project with Vite. |
| `nimp preview [options]` | Serve and preview the output of a Vite build. |
| `nimp task [name]` | List or run Goose tasks with a native launcher. |
| `nimp engine` | Print the active launcher and engine versions as JSON. |
| `nimp --version` | Print the Nimp version. |

Legacy package scripts can still call `npm` or `npx`. Nimp makes shims for
its bundled engine available on the script process’s path. To pass
arguments to a package script, use `nimp run <script> -- <args>`.
