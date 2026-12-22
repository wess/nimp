import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { execFile } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { engine, version } from '../src/node/runtime.js'
import { invoke, manifest, run, sandbox } from './helpers/index.js'
import { registry } from './helpers/registry.js'

test('native launcher, full engine command list, and Goose YAML tasks', async (t) => {
  const { root, env } = await sandbox(t)
  const info = JSON.parse(await run(root, env, 'engine'))
  assert.equal(info.nimp, version)
  assert.equal(info.npm, engine('./package.json').version)
  assert.equal((await run(root, env, '--version')).trim(), version)

  const native = new URL(`../bin/native/${process.platform}/${process.arch}/nimp`, import.meta.url)
  if (!existsSync(native)) {
    assert.equal(info.launcher, 'node')
  } else {
    assert.equal(info.launcher, 'libgoose')
    await writeFile(join(root, 'nimp.yaml'), 'tasks:\n  hello: "echo hello from libgoose"\n')
    assert.match(await run(root, env, 'task', 'hello'), /hello from libgoose/)
  }

  const commands = (await run(root, env, 'help', 'commands')).trim().split('\n')
  assert.deepEqual(commands, engine('./lib/utils/cmd-list.js').commands)
  assert.match(await run(root, env, 'help', 'install'), /install/)
})

test('project tools run local Vite and Node without changing package scripts', async (t) => {
  const { root, env } = await sandbox(t)
  await manifest(root, { name: 'tools', scripts: { test: 'node report.mjs package-script' } })
  await writeFile(join(root, 'report.mjs'), 'console.log(JSON.stringify(process.argv.slice(2)))\n')
  await writeFile(join(root, 'fixture.test.mjs'), 'import { test } from "node:test"\ntest("direct Node test", () => {})\n')

  const args = ['--filter', 'with spaces', '--watch']
  assert.deepEqual(JSON.parse(await run(root, env, 'run', '--file', 'report.mjs', ...args)), args)
  assert.match(await run(root, env, 'test', '--node', 'fixture.test.mjs'), /direct Node test/)
  assert.match(await run(root, env, 'test'), /\["package-script"\]/)

  await writeFile(join(root, 'fail.mjs'), 'process.exitCode = 23\n')
  assert.equal((await invoke(root, env, 'run', '--file', 'fail.mjs')).status, 23)

  const missing = await invoke(root, env, 'dev')
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /nimp add -D vite/)

  const vite = join(root, 'node_modules', 'vite')
  await manifest(vite, {
    name: 'vite', exports: { './package.json': './package.json' }, bin: { vite: './cli.mjs' },
  })
  await writeFile(join(vite, 'cli.mjs'), 'console.log(JSON.stringify(process.argv.slice(2)))\n')
  for (const argv of [['dev', '--port', '3000'], ['build', '--mode', 'fixture'], ['preview', '--host', 'localhost']]) {
    assert.deepEqual(JSON.parse(await run(root, env, ...argv)), argv)
  }
})

test('scoped registry, dependency graph, lockfile, frozen installs, and offline cache', async (t) => {
  const { root, env } = await sandbox(t)
  const fake = await registry(t, root)
  await fake.add({ name: 'nimp-leaf', version: '1.0.0' }, { 'index.js': 'module.exports = 42\n' })
  await fake.add({ name: 'nimp-peer', version: '1.0.0' }, { 'index.js': 'module.exports = true\n' })
  await fake.add({
    name: '@nimp-fixture/app', version: '1.0.0',
    dependencies: { 'nimp-leaf': '^1.0.0' },
    peerDependencies: { 'nimp-peer': '^1.0.0' },
    bin: { 'nimp-fixture-bin': 'bin.js' },
  }, {
    'index.js': 'module.exports = require("nimp-leaf")\n',
    'bin.js': '#!/usr/bin/env node\nconsole.log("fixture binary", ...process.argv.slice(2))\n',
  })

  const project = { name: 'fixture', version: '1.0.0', scripts: {
    check: 'nimp-fixture-bin --from-script',
    legacy: 'npm run check',
    legacyexec: 'npx --offline -- nimp-fixture-bin --legacy',
  } }
  await manifest(root, project)
  await writeFile(join(root, '.npmrc'), `registry=${fake.url}\n@nimp-fixture:registry=${fake.url}\n`)
  await run(root, env, 'add', '@nimp-fixture/app@^1', '--ignore-scripts')
  const lockfile = join(root, 'package-lock.json')
  const locked = await readFile(lockfile, 'utf8')
  const lock = JSON.parse(locked)
  assert.ok(lock.packages['node_modules/nimp-leaf'].integrity.startsWith('sha512-'))
  assert.equal(lock.packages['node_modules/nimp-peer'].peer, true)
  assert.match(await run(root, env, 'why', 'nimp-leaf'), /@nimp-fixture\/app/)
  assert.match(await run(root, env, 'run', 'check'), /fixture binary --from-script/)
  assert.match(await run(root, env, 'run', 'legacy'), /fixture binary --from-script/)
  assert.match(await run(root, env, 'run', 'legacyexec'), /fixture binary --legacy/)
  assert.match(await run(root, env, 'exec', '--offline', '--', 'nimp-fixture-bin', '--arg'), /fixture binary --arg/)

  await mkdir(join(root, 'node_modules/extra'))
  const fetched = fake.requests.length
  await run(root, env, 'install', '--immutable', '--offline', '--ignore-scripts')
  assert.equal(fake.requests.length, fetched)
  assert.equal(existsSync(join(root, 'node_modules/extra')), false)
  assert.equal(await readFile(lockfile, 'utf8'), locked)

  const saved = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  await manifest(root, { ...saved, dependencies: { ...saved.dependencies, 'nimp-leaf': '^1.0.0' } })
  const stale = await invoke(root, env, 'install', '--frozen-lockfile', '--offline')
  assert.notEqual(stale.status, 0)
  assert.equal(await readFile(lockfile, 'utf8'), locked)
  assert.ok(existsSync(join(root, 'node_modules/@nimp-fixture/app/index.js')))

  await manifest(root, saved)
  await run(root, env, 'remove', '@nimp-fixture/app', '--ignore-scripts')
  assert.equal(existsSync(join(root, 'node_modules/@nimp-fixture/app')), false)
})

test('workspace selection, recursive order, scope globs, and graph closures', async (t) => {
  const { root, env } = await sandbox(t)
  await manifest(root, { name: 'monorepo', private: true, workspaces: ['packages/*'] })
  const script = 'node -p "require(\'./package.json\').name"'
  await manifest(join(root, 'packages/a'), {
    name: '@example/app', version: '1.0.0', dependencies: { core: '^1.0.0' }, scripts: { build: script },
  })
  await manifest(join(root, 'packages/z'), { name: 'core', version: '1.0.0', scripts: { build: script } })
  await manifest(join(root, 'packages/m'), { name: '@example/other', version: '1.0.0', scripts: { build: script } })
  for (const args of [
    ['--filter', '@example/app...', 'run', 'build'],
    ['run', 'build', '--filter=...core'],
    ['workspaces', 'foreach', 'run', 'build', '--filter=*', '--filter=!@example/other'],
  ]) {
    const output = await run(root, env, ...args)
    const labels = output.split('\n').filter((line) => ['@example/app', 'core', '@example/other'].includes(line))
    assert.deepEqual(labels, ['core', '@example/app'])
  }
  const recursive = await run(root, env, '-r', 'run', 'build')
  assert.match(recursive, /@example\/other/)
  const path = await run(root, env, 'run', 'build', '-F', './packages/a')
  assert.match(path, /@example\/app/)
  assert.doesNotMatch(path, /\ncore\n/)
  const miss = await invoke(root, env, '--filter=missing', 'run', 'build')
  assert.notEqual(miss.status, 0)
  assert.match(miss.stderr, /No workspaces matched/)
})

test('isolated store, dlx arguments, and registry publication', async (t) => {
  const { root, env } = await sandbox(t)
  const fake = await registry(t, root)
  env.npm_config_registry = fake.url
  await fake.add({ name: 'nimp-leaf', version: '1.0.0' }, { 'index.js': 'module.exports = 42\n' })
  await fake.add({
    name: 'nimp-tool', version: '1.0.0', dependencies: { 'nimp-leaf': '^1.0.0' }, bin: { 'nimp-tool': 'bin.js' },
  }, { 'bin.js': '#!/usr/bin/env node\nconsole.log("tool", JSON.stringify(process.argv.slice(2)))\n' })
  await manifest(root, { name: 'nimp-publish-fixture', version: '1.0.0', dependencies: { 'nimp-tool': '^1.0.0' } })
  await writeFile(join(root, 'index.js'), 'module.exports = true\n')
  await writeFile(env.npm_config_userconfig, `//${new URL(fake.url).host}/:_authToken=nimp-fixture-token\n`)
  await run(root, env, 'install', '--isolated', '--ignore-scripts')
  assert.ok(existsSync(join(root, 'node_modules/.store')))
  assert.match(await run(root, env, 'dlx', 'nimp-tool@1.0.0', '--example', 'two words'), /tool \["--example","two words"\]/)
  assert.equal((await run(root, env, 'whoami')).trim(), 'nimp-fixture')
  await run(root, env, 'publish', '--ignore-scripts', '--tag', 'next')
  const published = fake.published.get('nimp-publish-fixture')
  assert.equal(published['dist-tags'].next, '1.0.0')
  assert.ok(Object.values(published._attachments)[0].data)
})

test('Git dependencies are locked and local workspace dependencies are linked', async (t) => {
  const { root, env } = await sandbox(t)
  const upstream = join(root, 'upstream')
  const project = join(root, 'project')
  await manifest(upstream, { name: 'nimp-git-fixture', version: '1.0.0' })
  await writeFile(join(upstream, 'index.js'), 'module.exports = "git fixture"\n')
  const git = promisify(execFile)
  await git('git', ['init', '--quiet'], { cwd: upstream })
  await git('git', ['add', 'package.json', 'index.js'], { cwd: upstream })
  await git('git', ['-c', 'user.name=Nimp Test', '-c', 'user.email=nimp@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'Add fixture'], { cwd: upstream })
  const { stdout } = await git('git', ['rev-parse', 'HEAD'], { cwd: upstream })
  const sha = stdout.trim()
  await manifest(project, {
    name: 'git-fixture-app', version: '1.0.0', private: true, workspaces: ['packages/*'], dependencies: {
      'nimp-git-fixture': 'git+' + pathToFileURL(upstream).href + '#' + sha,
      'nimp-workspace-fixture': '1.0.0',
    },
  })
  await manifest(join(project, 'packages/local'), { name: 'nimp-workspace-fixture', version: '1.0.0' })
  await run(project, env, 'install', '--ignore-scripts')
  const lock = JSON.parse(await readFile(join(project, 'package-lock.json'), 'utf8'))
  assert.ok(lock.packages['node_modules/nimp-git-fixture'].resolved.endsWith('#' + sha))
  assert.equal(lock.packages['node_modules/nimp-workspace-fixture'].link, true)
  assert.equal(lock.packages['node_modules/nimp-workspace-fixture'].resolved, 'packages/local')
})

test('the distribution installs offline and runs through its package bin', async (t) => {
  const { root, env } = await sandbox(t)
  env.npm_config_registry = 'http://127.0.0.1:9/'
  const source = fileURLToPath(new URL('../', import.meta.url))
  const { name } = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'))
  const [pack] = JSON.parse(await run(root, env, 'pack', source, '--json', '--pack-destination', root, '--ignore-scripts'))
  assert.ok(pack.bundled.includes('npm'))
  assert.ok(pack.files.some((file) => file.path === 'node_modules/npm/package.json'))

  const prefix = join(root, 'prefix')
  await run(root, env, 'install', '--global', '--prefix', prefix, '--offline', '--ignore-scripts', join(root, pack.filename))
  const modules = process.platform === 'win32' ? join(prefix, 'node_modules') : join(prefix, 'lib', 'node_modules')
  const executable = join(modules, name, 'bin', 'nimp')
  const { stdout } = await promisify(execFile)(process.execPath, [executable, 'engine'], { cwd: root, env })
  const info = JSON.parse(stdout)
  assert.equal(info.nimp, version)
  const native = `bin/native/${process.platform}/${process.arch}/nimp`
  if (existsSync(new URL('../' + native, import.meta.url))) {
    assert.ok(pack.files.some((file) => file.path === native))
    assert.equal(info.launcher, 'libgoose')
  }
  const shim = process.platform === 'win32' ? join(prefix, 'nimp.cmd') : join(prefix, 'bin', 'nimp')
  assert.ok(existsSync(shim))
})
