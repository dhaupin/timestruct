/**
 * The probe corpus.
 *
 * One case per hostile input this package has been asked to survive, and the
 * verdict it must get. The unit suites assert behaviour; this file asserts
 * verdicts, so a pass that finds something new appends a case here and the next
 * pass starts from the list instead of from a blank page.
 *
 * Every case builds a valid input and then changes exactly one thing, so a
 * failure says which change the package stopped noticing.
 *
 * Run with `npm run probes`.
 */
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { MonoTick } from '../src/mono.js'
import { lint, record } from '../src/record.js'
import { parseStamp, stamp } from '../src/stamp.js'

const dirs: string[] = []
const scratch = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'timestruct-probe-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const AT = new Date('2026-12-20T11:24:00Z')
const ZONE = 'America/New_York'
const wall = (): string => stamp(AT, ZONE)
const base = () => record({ kind: 'tick', clock: 'sandbox', at: AT, zone: ZONE })

describe('a number that stops being a number', () => {
  it('the counter asked to go past the last exact integer', () => {
    const path = join(scratch(), '.tick')
    writeFileSync(path, String(Number.MAX_SAFE_INTEGER))
    expect(() => new MonoTick(path).next()).toThrow(/not exact/)
  })

  it('the counter path is a directory', () => {
    const path = join(scratch(), '.tick')
    mkdirSync(path)
    expect(() => new MonoTick(path)).toThrow(/is a directory, not a counter/)
  })

  it('a rename that fails leaves nothing behind', () => {
    const path = join(scratch(), '.tick')
    const counter = new MonoTick(path)
    mkdirSync(path)
    expect(() => counter.next()).toThrow()
    expect(readdirSync(dirname(path))).toEqual(['.tick'])
    expect(counter.value).toBe(0)
  })
})

describe('a record that claims something the clock did not say', () => {
  it('a caller-supplied wall does not survive the clock', () => {
    const forged = record({ kind: 'tick', clock: 'sandbox', at: AT, zone: ZONE, wall: '1999-01-01T00:00:00Z (UTC 00:00, UTC)' })
    expect(forged.wall).toBe(wall())
  })

  it('a record with no kind', () => {
    const { kind, ...kindless } = base()
    expect(kind).toBe('tick')
    expect(lint([kindless]).map((problem) => problem.code)).toContain('no-kind')
  })

  it('a skew that arrived from JSON as a string', () => {
    expect(lint([{ ...base(), skew_s: '7200' }]).map((problem) => problem.code)).toContain('skew-refused')
  })

  it('a mono that arrived from JSON as a string', () => {
    expect(lint([{ ...base(), mono: '7' }]).map((problem) => problem.code)).toContain('mono-malformed')
  })

  it('mono: null is the documented tolerance, and back.json names its end date', () => {
    // Written by the Python dialect before it was fixed; the files are on disk.
    expect(lint([{ ...base(), mono: null }])).toEqual([])
  })
})

describe('a stamp that cannot be read back', () => {
  it('a year outside the four-digit wire format', () => {
    expect(() => stamp(new Date('+275760-09-13T00:00:00Z'))).toThrow(/wire format/)
  })

  it('an abbreviation the zone does not use is corrected, not carried', () => {
    const lying = wall().replace(/, EST\)$/, ', EDT)')
    expect(lying).not.toBe(wall())
    const parsed = parseStamp(lying)
    expect(parsed?.abbrev).toBe('EST')
    expect(parsed?.text).toBe(wall())
  })

  it('a local time that is not that zone local time', () => {
    expect(parseStamp(wall().replace('06:24', '06:25'))).toBeNull()
  })

  it('a zone that is not IANA', () => {
    expect(parseStamp(wall().replace(ZONE, 'Mars/Olympus'))).toBeNull()
  })

  it('two spaces where the format has one', () => {
    expect(parseStamp(wall().replace(' (', '  ('))).toBeNull()
  })
})

describe('a record set that is not a set', () => {
  it('lint handed something that is not an array', () => {
    expect(() => lint({ kind: 'tick' } as never)).toThrow()
  })
})
