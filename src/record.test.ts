import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MonoTick } from './mono.js'
import { SKEW_REFUSE, SKEW_WARN, lint, record, refusals, type TimestampRecord } from './record.js'
import { stamp } from './stamp.js'

const at = (iso: string): Date => new Date(iso)
const wall = stamp(at('2026-12-27T11:24:07Z'), 'America/New_York')

describe('records name their clock', () => {
  it('writes the four fields a record needs', () => {
    const r = record({ kind: 'tick', clock: 'sandbox:date -u', tick: 3, at: at('2026-12-27T11:24:07Z'), note: 'first' })
    expect(r).toEqual({ wall, clock: 'sandbox:date -u', kind: 'tick', note: 'first', mono: 3 })
  })

  it('carries a measured skew only when one was measured', () => {
    expect(record({ kind: 'tick', clock: 'unknown', at: at('2026-12-27T11:24:07Z') }).skew_s).toBeUndefined()
    expect(record({ kind: 'tick', clock: 'unknown', skew: 12 }).skew_s).toBe(12)
  })

  it('accepts "unknown" as a clock name, because a guess is worse', () => {
    expect(refusals(lint([record({ kind: 'tick', clock: 'unknown' })]))).toEqual([])
  })
})

describe('a record cannot be talked out of its own halves', () => {
  it('ignores a caller that passes the fields it derives', () => {
    const forged = record({
      kind: 'tick',
      clock: 'sandbox',
      at: at('2026-12-27T11:24:07Z'),
      wall: '1999-01-01T00:00:00Z (UTC 00:00, UTC)',
      mono: 7,
      skew_s: 99999,
    } as never)
    expect(forged.wall).toBe(wall)
    expect(forged.mono).toBeUndefined()
    expect(forged.skew_s).toBeUndefined()
  })
})

describe('the linter refuses what cannot be trusted and nothing about style', () => {
  const good = (): TimestampRecord[] => [
    record({ kind: 'tick', clock: 'sandbox:date -u', tick: 1, at: at('2026-12-27T11:24:07Z') }),
    record({ kind: 'tick', clock: 'sandbox:date -u', tick: 2, at: at('2026-12-27T11:25:07Z') }),
  ]

  it('passes a clean pair', () => {
    expect(lint(good())).toEqual([])
  })

  it('refuses a record with no clock source', () => {
    expect(refusals(lint([{ wall, kind: 'tick', clock: '' }]))[0]?.code).toBe('no-clock')
    expect(refusals(lint([{ wall, kind: 'tick' } as TimestampRecord]))[0]?.code).toBe('no-clock')
    expect(refusals(lint([{ wall, kind: 'tick', clock: '   ' }]))[0]?.code).toBe('no-clock')
  })

  it('refuses a missing or malformed wall stamp', () => {
    expect(refusals(lint([{ kind: 'tick', clock: 'sandbox' } as TimestampRecord]))[0]?.code).toBe('wall-missing')
    expect(refusals(lint([{ wall: '4:09 EST', kind: 'tick', clock: 'human' }]))[0]?.code).toBe('wall-malformed')
    expect(refusals(lint([{ wall: '2026-12-27T11:24:07Z', kind: 'tick', clock: 'sandbox' }]))[0]?.code).toBe('wall-malformed')
  })

  it('refuses halves that disagree, by name', () => {
    const problem = refusals(lint([{ wall: '2026-12-27T11:24:07Z (America/New_York 13:24, EST)', kind: 'tick', clock: 'human' }]))[0]
    expect(problem?.code).toBe('wall-inconsistent')
  })

  it('refuses a counter that goes backwards', () => {
    const problems = refusals(lint([record({ kind: 'tick', clock: 'sandbox', tick: 5 }), record({ kind: 'tick', clock: 'sandbox', tick: 4 })]))
    expect(problems.map((problem) => problem.code)).toEqual(['mono-backwards'])
  })

  it('refuses a counter used twice, and says that rather than backwards', () => {
    const problems = refusals(lint([...good(), record({ kind: 'tick', clock: 'sandbox', tick: 1 })]))
    expect(problems.map((problem) => problem.code)).toEqual(['mono-duplicate'])
  })

  it('refuses a counter that is not a number', () => {
    const problem = refusals(lint([{ wall, kind: 'tick', clock: 'sandbox', mono: '1' as unknown as number }]))[0]
    expect(problem?.message).toMatch(/not a number/)
  })

  it('carries a skew past a minute and refuses one past an hour', () => {
    expect(SKEW_WARN).toBe(60)
    expect(SKEW_REFUSE).toBe(3600)
    const carried = lint([record({ kind: 'tick', clock: 'sandbox', tick: 1, skew: 90 })])
    expect(carried.map((problem) => problem.code)).toContain('skew-warn')
    expect(refusals(carried)).toEqual([])
    const refused = lint([record({ kind: 'tick', clock: 'sandbox', tick: 1, skew: 7200 })])
    expect(refusals(refused).map((problem) => problem.code)).toContain('skew-refused')
  })

  it('lets a caller name the tick key, for a store that calls it something else', () => {
    const records: TimestampRecord[] = [
      { wall, kind: 'tick', clock: 'sandbox', seq: 2 } as TimestampRecord,
      { wall, kind: 'tick', clock: 'sandbox', seq: 1 } as TimestampRecord,
    ]
    expect(refusals(lint(records, { tickKey: 'seq' })).map((problem) => problem.code)).toContain('mono-backwards')
  })
})

describe('the counter survives a crash', () => {
  const tick = (): string => join(mkdtempSync(join(tmpdir(), 'timestruct-')), '.tick')

  it('starts at zero, advances, and persists', () => {
    const path = tick()
    const first = new MonoTick(path)
    expect(first.value).toBe(0)
    expect(first.next()).toBe(1)
    expect(first.next()).toBe(2)
    expect(readFileSync(path, 'utf8')).toBe('2')
    expect(new MonoTick(path).next()).toBe(3)
  })

  it('gives a second reader the number it has not taken yet', () => {
    const path = tick()
    const a = new MonoTick(path)
    a.next()
    const b = new MonoTick(path)
    expect(b.value).toBe(1)
    expect(b.next()).toBe(2)
  })

  it('refuses a counter past the largest exact integer instead of stalling', () => {
    const path = tick()
    writeFileSync(path, String(Number.MAX_SAFE_INTEGER + 2))
    expect(() => new MonoTick(path)).toThrow(/past the largest exact integer/)
  })

  it('refuses to hand out a number it cannot count past', () => {
    const path = tick()
    writeFileSync(path, String(Number.MAX_SAFE_INTEGER))
    const counter = new MonoTick(path)
    expect(() => counter.next()).toThrow(/cannot go past/)
    expect(readFileSync(path, 'utf8')).toBe(String(Number.MAX_SAFE_INTEGER))
  })

  it('refuses a corrupt counter instead of resetting it to zero', () => {
    const path = tick()
    writeFileSync(path, 'not a number')
    expect(() => new MonoTick(path)).toThrow(/refusing to reset it to 0/)
  })

  it('leaves no temporary file behind when the rename fails', () => {
    const path = tick()
    const dir = dirname(path)
    const counter = new MonoTick(path)
    // A directory where the counter file should be makes the rename fail after
    // the temporary has been written.
    mkdirSync(path)
    expect(() => counter.next()).toThrow()
    expect(readdirSync(dir)).toEqual(['.tick'])
    expect(counter.value).toBe(0)
  })

  it('names a directory where the counter should be', () => {
    const path = tick()
    mkdirSync(path)
    expect(() => new MonoTick(path)).toThrow(/is a directory, not a counter/)
  })

  it('leaves no temporary file behind', () => {
    const path = tick()
    new MonoTick(path).next()
    new MonoTick(path).next()
    expect(readdirSync(dirname(path))).toEqual(['.tick'])
  })
})

describe('a record that arrived as JSON is checked by its values, not its types', () => {
  const codes = (entry: TimestampRecord): string[] => lint([entry]).map((problem) => problem.code)

  it('refuses a skew that was never measured as a number', () => {
    expect(codes({ wall, clock: 'sandbox', kind: 'tick', skew_s: '7200' } as never)).toContain('skew-refused')
    expect(codes({ wall, clock: 'sandbox', kind: 'tick', skew_s: Number.NaN })).toContain('skew-refused')
    expect(codes({ wall, clock: 'sandbox', kind: 'tick', skew_s: 30 })).toEqual([])
  })

  it('refuses a record with no kind, the same way it refuses one with no clock', () => {
    expect(codes({ wall, clock: 'sandbox' } as never)).toContain('no-kind')
    expect(codes({ wall, clock: 'sandbox', kind: '   ' })).toContain('no-kind')
  })

  it('reads the null a Python-written record carries as "no tick"', () => {
    // timestruct.py wrote `"mono": null` for a record with no counter. That is an
    // absent tick, not a malformed one, and those files are on disk already.
    expect(codes({ wall, clock: 'sandbox', kind: 'tick', mono: null } as never)).toEqual([])
    expect(codes({ wall, clock: 'sandbox', kind: 'tick', mono: 1.5 })).toContain('mono-malformed')
    expect(codes({ wall, clock: 'sandbox', kind: 'tick', mono: '1' } as never)).toContain('mono-malformed')
  })
})
