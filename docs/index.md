# Nimp manual

Nimp is an npm-compatible package manager for Node.js. Use your existing
`package.json`, `package-lock.json` or `npm-shrinkwrap.json`, and `.npmrc`.
It adds dependency-ordered workspace filters, frozen installs, a linked
install mode, direct Node tooling, and commands for the Vite in your project.

## Start here

- [Install and get started](start.md) with an existing project or a new package.
- [Manage dependencies and lockfiles](packages.md), including offline installs
  and scoped registries.
- [Select workspaces](workspaces.md) by name, path, glob, dependency, or dependent.
- [Develop with Vite](web.md) and [run source files and tests](node.md).
- [Define Goose tasks](tasks.md) for workflows you repeat across projects.

## Reference

- [Command reference](commands.md)
- [Build and package Nimp from source](source.md)
- [Troubleshoot an install, a command, or a launcher](troubleshooting.md)

## How Nimp works

The package bundles a pinned npm 11.19.1 engine. Node runs its command modules
for registry access, dependency resolution, lockfiles, lifecycle scripts, and
publication. On supported macOS and Linux targets, a launcher linked with
`libgoose.a` dispatches package commands to Node and handles `nimp.yaml`
tasks. Windows runs the package engine directly with Node.

Follow the [three-part tutorial on the Goose site](https://wess.io/goose/docs/library/nimp/)
to build a real workspace, trace the native dispatch path, and add a command
to Nimp.
