import { delimiter } from 'node:path'
import { fileURLToPath } from 'node:url'
import { engine, version } from './runtime.js'
import { options } from './options.js'
import { selectWorkspaces } from './workspaces.js'
import { checkImmutable } from './immutable.js'

const help = `nimp ${version} — Node.js package management through Goose

  nimp install [package...]        Install project dependencies or add packages
  nimp ci                          Clean install from package-lock.json
  nimp install --immutable         Frozen installation for CI
  nimp install --isolated          Linked dependency layout with a local store
  nimp run <script> [-- <args>]      Run a package.json script
  nimp run --file [--watch] <file>   Run a source file with Node.js
  nimp test --node [--watch]        Run the built-in Node.js test runner
  nimp dev [options]               Start the project's Vite development server
  nimp build [options]             Build the project with Vite
  nimp preview [options]           Preview the Vite production build
  nimp -r run <script>              Run across workspaces in dependency order
  nimp --filter <selector> run <script>
  nimp why <package>               Explain why a package is installed
  nimp dlx <package> [args...]      Run a package executable from the cache
  nimp task [name]                  Run a Goose task from nimp.yaml
  nimp engine                      Report the launcher and Node engine versions
  nimp help <command>               Show help for a compatible npm command
  nimp help commands                List the supported npm commands

Standard npm commands, flags, .npmrc files, and package-lock.json work as usual.
`

async function main(argv) {
  if (!argv.length || (argv.length === 1 && ['--help', '-h', 'help'].includes(argv[0]))) {
    process.stdout.write(help)
    return
  }
  if (argv.length === 1 && ['--version', '-v', '-V'].includes(argv[0])) {
    console.log(version)
    return
  }
  if (argv[0] === 'engine') {
    console.log(JSON.stringify({
      nimp: version,
      launcher: process.env.NIMP_ENGINE === 'libgoose' ? 'libgoose' : 'node',
      npm: engine('./package.json').version,
      node: process.version,
    }))
    return
  }
  if (argv[0] === 'help' && argv[1] === 'commands' && argv.length === 2) {
    console.log(engine('./lib/utils/cmd-list.js').commands.join('\n'))
    return
  }
  if (argv[0] === 'task') {
    throw new Error('Goose tasks require the native launcher. Run ./scripts/build with Goose and libgoose installed.')
  }

  await runEngine(options(argv))
}

async function runEngine({ args, filters, recursive, immutable, isolated }) {
  const Npm = engine('./lib/npm.js')
  const ExitHandler = engine('./lib/cli/exit-handler.js')
  const { deref } = engine('./lib/utils/cmd-list.js')

  engine('graceful-fs').gracefulify(engine('node:fs'))
  const compatibility = fileURLToPath(new URL('../../bin/compat/', import.meta.url))
  process.env.PATH = [compatibility, process.env.PATH].filter(Boolean).join(delimiter)
  process.env.NIMP_NODE = process.execPath
  process.env.NIMP_NPM_CLI = engine.resolve('./bin/npm-cli.js')
  process.env.NIMP_NPX_CLI = engine.resolve('./bin/npx-cli.js')
  process.argv = [process.argv[0], process.argv[1], ...args]
  process.title = 'nimp'
  const npm = new Npm()
  const exit = new ExitHandler({ process })
  exit.setNpm(npm)
  exit.registerUncaughtHandlers()

  let loaded
  try {
    loaded = await npm.load()
  } catch (error) {
    return exit.exit(error)
  }
  if (!loaded.exec) return exit.exit()

  let command = loaded.command
  let operands = loaded.args
  try {
    if (command === 'help' && operands.length === 1 && deref(operands[0])) {
      npm.config.set('usage', true, 'cli')
      command = operands[0]
      operands = []
    }

    if (command === 'workspaces' && operands[0] === 'foreach') {
      recursive = true
      command = operands[1]
      operands = operands.slice(2)
      if (!['run', 'run-script', 'test', 'start', 'stop', 'exec'].includes(command)) {
        throw new Error('Usage: nimp workspaces foreach <run|test|start|stop|exec> [args]')
      }
    }

    if (command === 'dlx') {
      if (!operands.length) throw new Error('Usage: nimp dlx <package> [args]')
      npm.config.set('yes', true, 'cli')
      command = 'exec'
    }

    if (!command) throw new Error('Specify a command. See nimp --help.')
    if (immutable) {
      if (!['install', 'ci'].includes(deref(command)) || operands.length) {
        throw new Error('--immutable requires install or ci with no package arguments')
      }
      await checkImmutable(npm.localPrefix)
      command = 'ci'
    }
    if (isolated) npm.config.set('install-strategy', 'linked', 'cli')

    if (recursive || filters.length) {
      if (npm.global) throw new Error('Workspace selection cannot be combined with a global command')
      const selected = await selectWorkspaces(npm.localPrefix, filters)
      npm.config.set('workspace', selected, 'cli')
    }
  } catch (error) {
    console.error(`nimp: ${error.message}`)
    process.exitCode = 1
    return exit.exit()
  }
  try {
    await npm.exec(command, operands)
    return exit.exit()
  } catch (error) {
    return exit.exit(error)
  }
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`nimp: ${error.message}\n`)
  process.exitCode = 1
}
