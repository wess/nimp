import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { constants } from 'node:os'
import { dirname, resolve } from 'node:path'

export async function runProjectTool(argv) {
  const [command, option, ...args] = argv

  if (command === 'run' && option === '--file') {
    const nodeOptions = []
    if (args[0] === '--watch') nodeOptions.push(args.shift())
    if (args[0] === '--') args.shift()
    if (!args[0]) throw new Error('Usage: nimp run --file [--watch] <file> [args...]')
    return runNode([...nodeOptions, '--', ...args])
  }

  if (command === 'test' && option === '--node') {
    const env = { ...process.env }
    // The runner must start a new test session even when called from a test.
    delete env.NODE_TEST_CONTEXT
    return runNode(['--test', ...args], env)
  }

  if (['dev', 'build', 'preview'].includes(command)) {
    return runNode([viteCLI(), ...argv])
  }

  return false
}

function viteCLI() {
  const project = createRequire(resolve('package.json'))
  let manifest
  try {
    manifest = project.resolve('vite/package.json')
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error
    throw new Error('Install Vite in this project with nimp add -D vite.')
  }
  const { bin } = project(manifest)
  return resolve(dirname(manifest), bin.vite)
}

async function runNode(args, env) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env })
  const interrupt = () => child.kill('SIGINT')
  const terminate = () => child.kill('SIGTERM')
  process.on('SIGINT', interrupt)
  process.on('SIGTERM', terminate)
  try {
    const [code, signal] = await once(child, 'exit')
    process.exitCode = code ?? 128 + constants.signals[signal]
  } finally {
    process.off('SIGINT', interrupt)
    process.off('SIGTERM', terminate)
  }
  return true
}
