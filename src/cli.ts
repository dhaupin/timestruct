#!/usr/bin/env node
/**
 * `timestruct` - the wire format and the linter, from a shell.
 *
 * `lint` is the one that belongs in CI: it reads JSON Lines, refuses records
 * whose clock is missing or whose counter goes backwards, and exits non-zero so
 * a commit that writes a rumour cannot land quietly.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DEFAULT_ZONE, parseStamp, stamp, stampProblem } from './stamp.js'
import { lint, refusals, type TimestampRecord } from './record.js'
import { selftest } from './index.js'

// Read from the shipped manifest, not a literal: `--version` printed 0.1.0
// through a 0.9.0 pack because the number lived in two places.
function packagedVersion(): string {
  try {
    const manifest = fileURLToPath(new URL('../package.json', import.meta.url))
    return (JSON.parse(readFileSync(manifest, 'utf8')) as { version?: string }).version ?? '0.0.0'
  } catch {
    return '0.0.0'
  }
}

const USAGE = `timestruct - one timestamp, two halves, and a clock that names itself

  timestruct stamp [--zone ZONE] [--at ISO]   write a two-half stamp
  timestruct parse "<stamp>"                  read one back, as JSON
  timestruct lint <file.jsonl> [--json]       refuse untrustworthy records
  timestruct selftest                         run the built-in checks
  timestruct --version

The default zone is ${DEFAULT_ZONE}; "now" is read from this machine, and a
record that cannot name its clock should say "unknown" instead of guessing.
`

function parseArgs(argv: string[]): { command: string; positional: string[]; flags: Record<string, string> } {
  const [command = '', ...rest] = argv
  const positional: string[] = []
  const flags: Record<string, string> = {}
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i] ?? ''
    if (arg.startsWith('--')) {
      const [name, inline] = arg.slice(2).split('=')
      if (!name) continue
      if (inline !== undefined) flags[name] = inline
      else if (rest[i + 1] && !rest[i + 1]?.startsWith('--')) flags[name] = rest[++i] as string
      else flags[name] = 'true'
    } else positional.push(arg)
  }
  return { command, positional, flags }
}

function main(argv: string[]): number {
  const { command, positional, flags } = parseArgs(argv)
  if (command && flags.help === 'true') {
    process.stdout.write(USAGE)
    return 0
  }
  switch (command) {
    case '--version':
    case '-v':
    case 'version':
      process.stdout.write(`${packagedVersion()}\n`)
      return 0
    case 'help':
    case '--help':
    case '-h':
      process.stdout.write(USAGE)
      return 0
    case 'stamp': {
      const at = flags.at ? new Date(flags.at) : undefined
      if (at && Number.isNaN(at.getTime())) {
        console.error(`timestruct: --at "${flags.at}" is not an instant`)
        return 2
      }
      try {
        console.log(stamp(at, flags.zone ?? DEFAULT_ZONE))
      } catch (error) {
        console.error((error as Error).message)
        return 2
      }
      return 0
    }
    case 'parse': {
      const text = positional[0]
      if (!text) {
        console.error('timestruct: parse needs a stamp, in quotes')
        return 2
      }
      const problem = stampProblem(text)
      if (problem) {
        console.error(`timestruct: ${problem}`)
        return 1
      }
      const parsed = parseStamp(text)
      console.log(JSON.stringify({ ...parsed, instant: parsed?.instant.toISOString() }, null, 2))
      return 0
    }
    case 'lint': {
      const file = positional[0]
      if (!file) {
        console.error('timestruct: lint needs a JSON Lines file')
        return 2
      }
      const records: TimestampRecord[] = readFileSync(file, 'utf8')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, index) => {
          try {
            return JSON.parse(line) as TimestampRecord
          } catch {
            throw new Error(`${file}: line ${index + 1} is not JSON`)
          }
        })
      const problems = lint(records)
      if (flags.json === 'true') {
        console.log(JSON.stringify({ records: records.length, problems }, null, 2))
      } else {
        for (const problem of problems) {
          console.error(`timestruct: ${file}: record ${problem.record}: ${problem.message} [${problem.code}]`)
        }
        const refused = refusals(problems).length
        console.log(`timestruct: ${refused ? 'FAIL' : 'PASS'} (${records.length} record(s), ${refused} refused, ${problems.length - refused} carried)`)
      }
      return refusals(problems).length ? 1 : 0
    }
    case 'selftest': {
      for (const line of selftest()) console.log(`  ${line}`)
      console.log('timestruct: selftest ok')
      return 0
    }
    default:
      console.error(USAGE)
      return command ? 2 : 0
  }
}

process.exitCode = main(process.argv.slice(2))
