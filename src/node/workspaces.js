import { readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { engine } from './runtime.js'

const dependencyFields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']
const readManifest = async (directory) => JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'))

export async function selectWorkspaces(root, filters) {
  const mapWorkspaces = engine('@npmcli/map-workspaces')
  const paths = await mapWorkspaces({ cwd: root, pkg: await readManifest(root) })
  if (!paths.size) throw new Error('No workspaces found in package.json')

  const graph = new Map(await Promise.all([...paths].map(async ([name, directory]) => {
    const manifest = await readManifest(directory)
    const dependencies = new Set(dependencyFields.flatMap((field) => Object.keys(manifest[field] ?? {})))
    return [name, {
      path: './' + relative(root, directory).split(sep).join('/'),
      dependencies: [...dependencies].filter((dependency) => paths.has(dependency)),
    }]
  })))

  const includes = filters.filter((filter) => !filter.startsWith('!'))
  const excludes = filters.filter((filter) => filter.startsWith('!'))
  const selected = new Set(includes.length
    ? includes.flatMap((filter) => [...matching(graph, filter)])
    : graph.keys())
  for (const filter of excludes) {
    for (const name of matching(graph, filter.slice(1))) selected.delete(name)
  }
  if (!selected.size) throw new Error('No workspaces matched the requested filters')

  const visited = new Set()
  const ordered = []
  function visit(name) {
    if (visited.has(name) || !selected.has(name)) return
    visited.add(name)
    for (const dependency of graph.get(name).dependencies) visit(dependency)
    ordered.push(name)
  }
  for (const name of selected) visit(name)
  return ordered
}

function matching(graph, filter) {
  const { minimatch } = engine('minimatch')
  const leading = filter.startsWith('...')
  const trailing = filter.endsWith('...')
  const excludeSelf = filter.includes('^...')
    || filter.startsWith('...^')
  let pattern = filter
  if (leading) pattern = pattern.slice(3).replace(/^\^/, '')
  if (trailing) pattern = pattern.slice(0, -3).replace(/\^$/, '')
  if (!pattern) throw new Error('A workspace selector is missing its name or path')

  const paths = pattern.startsWith('./')
  const unscoped = !paths && !pattern.includes('/')
  const glob = /[*?\[\]{]/.test(pattern)
  const matches = (candidate) => minimatch(candidate, pattern, { nonegate: true })
  const direct = [...graph].filter(([name, workspace]) => {
    const value = paths ? workspace.path : name
    return matches(value) || (unscoped && glob && matches(name.split('/').at(-1)))
  }).map(([name]) => name)

  if (unscoped && !glob && !direct.length) {
    const shortNames = [...graph.keys()].filter((name) => name.endsWith('/' + pattern))
    if (shortNames.length === 1) direct.push(shortNames[0])
  }
  const selected = new Set(direct)
  if (leading || trailing) {
    const pending = [...selected]
    while (pending.length) {
      const name = pending.pop()
      const related = [
        ...(trailing ? graph.get(name).dependencies : []),
        ...(leading ? [...graph].filter(([, item]) => item.dependencies.includes(name)).map(([key]) => key) : []),
      ]
      for (const item of related) {
        if (selected.has(item)) continue
        selected.add(item)
        pending.push(item)
      }
    }
  }
  if (excludeSelf) for (const name of direct) selected.delete(name)
  return selected
}
