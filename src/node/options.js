// Remove Nimp's extensions before handing standard options to the npm parser.
export function options(argv) {
  const args = []
  const filters = []
  let recursive = false
  let immutable = false
  let isolated = false

  for (let i = 0; i < argv.length; i++) {
    const value = argv[i]
    if (value === '--') {
      args.push(...argv.slice(i))
      break
    }

    const [option, ...rest] = value.split('=')
    const setting = rest.length ? rest.join('=') : undefined
    switch (option) {
      case '--filter':
      case '-F': {
        const filter = setting ?? argv[++i]
        if (!filter || filter.startsWith('-')) throw new Error(`${option} requires a workspace selector`)
        filters.push(filter)
        break
      }
      case '-r':
      case '--recursive':
        recursive = boolean(option, setting)
        break
      case '--immutable':
      case '--frozen-lockfile':
        immutable = boolean(option, setting)
        break
      case '--isolated':
        isolated = boolean(option, setting)
        break
      case '--no-frozen-lockfile':
      case '--no-immutable':
        immutable = false
        break
      default:
        args.push(value)
    }
  }

  if (args[0] === 'dlx') {
    const program = args.slice(args[1] === '--' ? 2 : 1)
    if (!program.length) throw new Error('Usage: nimp dlx <package> [args]')
    args.splice(0, args.length, 'exec', '--yes', '--', ...program)
  }

  return { args, filters, recursive, immutable, isolated }
}

function boolean(option, value) {
  if (value === undefined || value === 'true') return true
  if (value === 'false') return false
  throw new Error(`${option} expects true or false`)
}
