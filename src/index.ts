/**
 * timestruct - one timestamp, two halves, and a clock that names itself.
 *
 * Four rules, in code:
 *
 * 1. Ordering is logical, never temporal: `mono` counts, and a wall stamp is
 *    metadata for humans.
 * 2. One wire format, both halves: instant and local reading together.
 * 3. Every record names its clock, or it is a rumour.
 * 4. Never infer "now" from context: ask a clock, or write `unknown`.
 */

export { DEFAULT_ZONE, WIRE_EXAMPLE, isZone, now, parseStamp, stamp, stampProblem, type Stamp } from './stamp.js'
export { MonoTick } from './mono.js'
export {
  SKEW_REFUSE,
  SKEW_WARN,
  lint,
  record,
  refusals,
  type Problem,
  type ProblemCode,
  type RecordInput,
  type TimestampRecord,
} from './record.js'

import { DEFAULT_ZONE, now, parseStamp, stamp } from './stamp.js'
import { lint, record, refusals } from './record.js'

/**
 * The self-test the reference implementation shipped, in the same shape: a good
 * record, a missing clock, a counter that goes backwards, and a 2h skew.
 */
export function selftest(): string[] {
  const lines: string[] = []
  const good = [
    record({ kind: 'tick', clock: 'sandbox:date -u', tick: 1, at: new Date('2026-12-27T11:24:07Z') }),
    record({ kind: 'tick', clock: 'sandbox:date -u', tick: 2, at: new Date('2026-12-27T11:25:07Z') }),
  ]
  const clean = refusals(lint(good))
  if (clean.length) throw new Error(`timestruct: selftest: a good pair was refused: ${clean.map((p) => p.message).join('; ')}`)
  lines.push(`good record: ${good[0]?.wall}`)

  const noClock = refusals(lint([{ wall: stamp(now()), clock: '', kind: 'tick' }]))
  if (!noClock.some((problem) => problem.code === 'no-clock')) throw new Error('timestruct: selftest: a record with no clock passed')

  const backwards = refusals(lint([...good, record({ kind: 'tick', clock: 'sandbox', tick: 1 })]))
  if (!backwards.some((problem) => problem.code === 'mono-backwards' || problem.code === 'mono-duplicate')) {
    throw new Error('timestruct: selftest: a backwards counter passed')
  }

  const skewed = refusals(lint([record({ kind: 'tick', clock: 'sandbox', tick: 9, skew: 7200 })]))
  if (!skewed.some((problem) => problem.code === 'skew-refused')) throw new Error('timestruct: selftest: a 2h skew passed')

  const parsed = parseStamp(good[0]?.wall ?? '')
  if (!parsed) throw new Error('timestruct: selftest: a stamp it just wrote did not parse')
  lines.push(`round trip: ${parsed.zone} ${parsed.local} ${parsed.abbrev}`)
  lines.push(`other zone: ${stamp(now(), 'Australia/Sydney')}`)
  lines.push(`default zone: ${DEFAULT_ZONE}`)
  return lines
}
