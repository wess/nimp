# Troubleshooting

## The shell cannot find nimp

Run `npm prefix --global` to find your npm prefix. On macOS and Linux,
add its `bin` directory to your path. On Windows, add the prefix itself.
If PowerShell blocks its script shim, run `nimp.cmd`.

## An immutable install reports a stale lockfile

Review the dependency changes in the root and workspace manifests. If they
are intentional, run `nimp install` and commit the updated lockfile.
If the install works online but fails with `--offline`, populate the npm
cache first and check that your CI job restores the correct cache.

## No workspaces matched

Run the command from the workspace root and check the names in each
workspace’s `package.json`. Quote `*`, `!`, and patterns that contain
spaces. Use a leading `./` to select a workspace by path.

## Nimp asks for Vite

Open the directory containing the app’s manifest and run `nimp install`.
Add Vite with `nimp add -D vite` when it is missing from the manifest.
Check the Vite package’s Node requirements if its CLI exits at startup.

## A Goose task wants the native launcher

Run `nimp engine`. GNU/Linux and macOS distributions include the native
launcher for x64 and arm64. Windows uses the Node launcher. Use
`nimp run <script>` for a portable package script, or
[build the launcher from source](source.md) on a supported platform.

## A registry returns 401 or 403

Check the registry configured for the package’s scope and use `nimp whoami`
with the intended registry. For publishing, confirm package ownership,
token write permission, and the registry’s authentication requirements.
Keep credentials in the environment or a credential store.

When filing an [issue](https://github.com/wess/nimp/issues), include the
command, platform, Node version, and the output of `nimp engine`.
Remove credentials from any logs or config you share.
