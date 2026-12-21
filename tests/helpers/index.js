import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../../bin/nimp', import.meta.url))

export async function sandbox(t) {
  const root = await mkdtemp(join(tmpdir(), 'nimp'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const tools = join(root, 'tools')
  await mkdir(tools)
  await writeFile(join(tools, 'npm'), '#!/bin/sh\necho Nimp invoked an external npm >&2\nexit 97\n', { mode: 0o755 })
  await writeFile(join(tools, 'npm.cmd'), '@exit /b 97\r\n')
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_config_/i.test(key))),
    PATH: tools + delimiter + process.env.PATH,
    npm_config_audit: 'false',
    npm_config_fund: 'false',
    npm_config_cache: join(root, 'cache'),
    npm_config_userconfig: join(root, 'user.npmrc'),
    npm_config_globalconfig: join(root, 'global.npmrc'),
  }
  delete env.NODE_TLS_REJECT_UNAUTHORIZED
  return { root, env }
}

export async function manifest(directory, pkg) {
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
}

export async function invoke(cwd, env, ...args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8').on('data', (text) => { stdout += text })
    child.stderr.setEncoding('utf8').on('data', (text) => { stderr += text })
    child.on('error', reject)
    child.on('close', (status, signal) => resolve({ status, signal, stdout, stderr }))
  })
}

export async function run(cwd, env, ...args) {
  const result = await invoke(cwd, env, ...args)
  assert.equal(result.status, 0, `nimp ${args.join(' ')}\n${result.stdout}\n${result.stderr}`)
  return result.stdout
}
