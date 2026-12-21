import { readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { engine } from './runtime.js'

const readJSON = async (path) => JSON.parse(await readFile(path, 'utf8'))

function declarations(pkg) {
  const optional = pkg.optionalDependencies ?? {}
  return {
    dependencies: Object.fromEntries(Object.entries(pkg.dependencies ?? {})
      .filter(([name]) => !Object.hasOwn(optional, name))),
    devDependencies: pkg.devDependencies ?? {},
    optionalDependencies: optional,
    peerDependencies: pkg.peerDependencies ?? {},
    peerDependenciesMeta: pkg.peerDependenciesMeta ?? {},
  }
}

export async function checkImmutable(root) {
  let lock
  for (const name of ['npm-shrinkwrap.json', 'package-lock.json']) {
    try {
      lock = await readJSON(join(root, name))
      break
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  if (!lock) throw new Error('An immutable install requires package-lock.json or npm-shrinkwrap.json')
  if (!lock.packages) return // The npm engine validates legacy lockfiles itself.

  const pkg = await readJSON(join(root, 'package.json'))
  const mapWorkspaces = engine('@npmcli/map-workspaces')
  const workspaces = await mapWorkspaces({ cwd: root, pkg })
  const packages = [['', pkg], ...await Promise.all([...workspaces.values()].map(async (directory) => [
    relative(root, directory).split(sep).join('/'),
    await readJSON(join(directory, 'package.json')),
  ]))]
  for (const [path, manifest] of packages) {
    if (!lock.packages[path] || !isDeepStrictEqual(declarations(manifest), declarations(lock.packages[path]))) {
      throw new Error(`The lockfile is out of date for ${path || 'package.json'}. Run nimp install to update it.`)
    }
  }
}
