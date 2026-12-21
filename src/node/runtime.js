import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
export const version = require('../../package.json').version
export const enginePath = process.env.NIMP_ENGINE_PACKAGE ?? require.resolve('npm/package.json')
export const engine = createRequire(enginePath)
