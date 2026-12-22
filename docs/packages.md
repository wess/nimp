# Dependencies and lockfiles

## Install, add, and remove

```sh
nimp install
nimp add is-number@7.0.0 --save-exact
nimp add -D typescript
nimp remove is-number
```

Nimp delegates installs and package specifications to its npm engine. Use
versions, ranges, tags, aliases, Git URLs, archive URLs, and local `file:`
paths in the usual npm format. Use `nimp outdated` to see available updates,
`nimp update` to update within allowed ranges, and `nimp why <name>` to see
which package brought in a dependency.

## Lock and repeat an install

Commit `package-lock.json` alongside the root and workspace manifests. With
`npm-shrinkwrap.json` present, Nimp uses that lockfile first. If you come from
another lockfile format, run `nimp install` to produce an npm lockfile and
review the resolved versions before committing it.

```sh
nimp install --immutable
nimp install --immutable --offline --ignore-scripts
```

`--immutable` and `--frozen-lockfile` are aliases. They check dependency
declarations in the root and workspace manifests against the lockfile, then
use npm’s clean-install path. Pass them with an install or CI command and
leave out package names. A stale manifest fails the check before the existing
install is removed. Update the lock with `nimp install` when the change is
intentional.

`--offline` uses npm’s cache. Populate it with a regular install on the same
machine or restore that cache in CI. `nimp config get cache` shows the cache
directory. Package lifecycle scripts can make their own network requests,
so use `--ignore-scripts` when you want to skip those scripts.

## Choose an install layout

```sh
nimp install --isolated
nimp install --immutable --isolated
```

The isolated layout asks the bundled engine for its experimental linked
install strategy. Packages live under `node_modules/.store` and dependencies
are linked into place. The lockfile stays in npm format. Keep the install
flags consistent between local development and CI.

## Registry and publishing

Nimp reads npm’s user and project configuration. Use scoped settings in
`.npmrc` when a project has more than one registry.

```ini
registry=https://registry.npmjs.org/
@myteam:registry=https://packages.example.com/
//packages.example.com/:_authToken=${TEAM_REGISTRY_TOKEN}
```

Supply the token through the environment or a credential store. The bundled
engine also handles `nimp login`, `nimp whoami`, `nimp audit`, and publication.

```sh
nimp pack --dry-run
nimp publish --access public
```

Use [npm’s publishing instructions](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry/)
for package ownership, authentication, and access settings.
