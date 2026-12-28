/**
 * Records and the linter that refuses the untrustworthy ones.
 *
 * Every record names its clock: `(value, source, skew)`, or it is a rumour. The
 * source is required in the type, so a caller cannot forget it and still
 * compile; `lint` re-checks at runtime anyway, because a record that arrived as
 * JSON never passed through the type system.
 */

import { DEFAULT_ZONE, stamp, stampProblem } from './stamp.js'

/** Skew past a minute is reported with the record; past an hour is refused. */
export const SKEW_WARN = 60
export const SKEW_REFUSE = 3600

export interface TimestampRecord {
  /** Logical order. Wall clock is metadata and never the tiebreaker. */
  mono?: number
  /** The two-half stamp, as `stamp()` writes it. */
  wall: string
  /** Which clock produced `wall`: `sandbox:date -u`, `human:4:09 EST`, `unknown`. */
  clock: string
  kind: string
  /** Signed seconds this clock disagreed with a reference, when it was measured. */
  skew_s?: number
  [key: string]: unknown
}

export interface RecordInput {
  kind: string
  clock: string
  at?: Date
  zone?: string
  tick?: number
  skew?: number
  [key: string]: unknown
}

/** The fields `record()` derives, which a caller's extra keys cannot replace. */
const DERIVED = ['wall', 'clock', 'kind', 'mono', 'skew_s'] as const

export function record({ kind, clock, at, zone = DEFAULT_ZONE, tick, skew, ...extra }: RecordInput): TimestampRecord {
  const fields: Record<string, unknown> = { ...extra }
  for (const key of DERIVED) delete fields[key]
  const out = { ...fields, wall: stamp(at, zone), clock, kind } as TimestampRecord
  if (tick !== undefined) out.mono = tick
  if (skew !== undefined) out.skew_s = skew
  return out
}

export type ProblemCode =
  | 'no-clock'
  | 'no-kind'
  | 'wall-missing'
  | 'wall-malformed'
  | 'wall-inconsistent'
  | 'mono-backwards'
  | 'mono-duplicate'
  | 'mono-malformed'
  | 'skew-refused'
  | 'skew-warn'

export interface Problem {
  /** Index of the record in the list handed to `lint`. */
  record: number
  code: ProblemCode
  /** `refused` fails a build; `warn` is reported and carried. */
  level: 'refused' | 'warn'
  message: string
}

/**
 * Refuse exactly what cannot be trusted, and nothing about style:
 * a record with no clock, a wall stamp that is not two consistent halves, a
 * counter that does not advance, and a measured skew past the thresholds.
 */
export function lint(records: readonly TimestampRecord[], options: { tickKey?: string } = {}): Problem[] {
  const tickKey = options.tickKey ?? 'mono'
  const problems: Problem[] = []
  let last: number | null = null
  const seen = new Set<number>()

  records.forEach((entry, index) => {
    const clock = entry.clock
    if (typeof clock !== 'string' || !clock.trim()) {
      problems.push({ record: index, code: 'no-clock', level: 'refused', message: 'no clock source' })
    }
    const kind = entry.kind
    if (typeof kind !== 'string' || !kind.trim()) {
      problems.push({ record: index, code: 'no-kind', level: 'refused', message: 'no kind' })
    }

    const wallProblem = stampProblem(entry.wall)
    if (wallProblem) {
      const code: ProblemCode = !entry.wall ? 'wall-missing' : wallProblem.startsWith('wall halves disagree') ? 'wall-inconsistent' : 'wall-malformed'
      problems.push({ record: index, code, level: 'refused', message: wallProblem })
    }

    const tick = entry[tickKey]
    // BACKSTRUCT: mono-null
    // The Python dialect wrote `mono: null` for "no tick". That is an absent
    // counter, not a broken one, and files already on disk carry it.
    if (tick === null) {
      // no tick
    } else if (typeof tick === 'number') {
      if (!Number.isSafeInteger(tick)) {
        problems.push({ record: index, code: 'mono-malformed', level: 'refused', message: `mono is ${JSON.stringify(tick)}, not a whole number` })
      } else {
        if (seen.has(tick)) {
          problems.push({ record: index, code: 'mono-duplicate', level: 'refused', message: `mono ${tick} was already used` })
        } else if (last !== null && tick <= last) {
          problems.push({ record: index, code: 'mono-backwards', level: 'refused', message: `mono ${tick} does not advance past ${last}` })
        }
        seen.add(tick)
        last = Math.max(last ?? tick, tick)
      }
    } else if (tick !== undefined) {
      problems.push({ record: index, code: 'mono-malformed', level: 'refused', message: `mono is ${JSON.stringify(tick)}, not a number` })
    }

    const skew = entry.skew_s
    // A skew that is not a number was never measured; `"7200"` from JSON, or
    // NaN, must not read as "measured, and fine".
    if (skew === undefined || skew === null) {
      // unmeasured
    } else if (typeof skew !== 'number' || !Number.isFinite(skew)) {
      problems.push({
        record: index,
        code: 'skew-refused',
        level: 'refused',
        message: `skew_s is ${JSON.stringify(skew)}, not a measured number of seconds`,
      })
    } else if (Math.abs(skew) > SKEW_REFUSE) {
      problems.push({ record: index, code: 'skew-refused', level: 'refused', message: `clock off by ${Math.round(skew)}s - refused` })
    } else if (Math.abs(skew) > SKEW_WARN) {
      problems.push({ record: index, code: 'skew-warn', level: 'warn', message: `clock off by ${Math.round(skew)}s - carried with the record` })
    }
  })

  return problems
}

/** The problems that fail a build: everything except the carried warnings. */
export const refusals = (problems: readonly Problem[]): Problem[] => problems.filter((problem) => problem.level === 'refused')
