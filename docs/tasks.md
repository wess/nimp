# Goose tasks

On a native launcher, Nimp uses libgoose to read named shell tasks from
`nimp.yaml`. Run `nimp engine` to check that the launcher is `libgoose`.

## Define a task

Place this file next to your project’s `package.json`.

```yaml
tasks:
  check: "nimp -r run test --if-present"
  verify: "nimp install --immutable"
```

```sh
nimp task
nimp task check
```

The first command lists available tasks. The second runs the `check`
entry. A package script can have the same name. `nimp run check`
uses `package.json` while `nimp task check` uses `nimp.yaml`.

Use shell commands compatible with the machines running the task. On
Windows, share cross-platform commands as package scripts and run them
with `nimp run`.

To trace a task through the launcher or add a native command, see
[Build and extend Nimp](https://wess.io/goose/docs/library/nimp/build.html)
and the [libgoose reference](https://wess.io/goose/docs/library/).
