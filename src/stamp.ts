/**
 * The wire format: `2026-12-27T11:24:07Z (America/New_York 06:24, EST)`.
 *
 * Instant and local reading together, so neither side converts in its head. A
 * stamp that carries only the instant is a different format, not a shorter one:
 * the local half is what a human checks, and a human checking a converted value
 * is a human checking a rumour.
 *
 * No dependency, no timezone table: `Intl` already ships the IANA database, and
 * an unknown zone throws there rather than silently formatting as UTC.
 */

export const WIRE_EXAMPLE = '2026-12-27T11:24:07Z (America/New_York 06:24, EST)'
export const DEFAULT_ZONE = 'America/New_York'

export interface Stamp {
  /** The instant, exactly as written. */
  instant: Date
  zone: string
  /** `HH:MM` in `zone`. */
  local: string
  /** `YYYY-MM-DD` in `zone` - the day the human beside that clock is having. */
  date: string
  /** `EST`, `GMT+5`, `+0545` - whatever the zone calls itself then. */
  abbrev: string
  /** The canonical text, reconstructed. */
  text: string
}

const INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
// A zone name is IANA-shaped: letters, digits, `_`, `-`, `+`, `/`.
// The abbreviation may itself carry a colon: `Intl` names a half-hour zone
// "GMT+5:30", and a format that refuses it is a format that only handles the
// zones its author lives in.
const STAMP_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z) \(([A-Za-z][A-Za-z0-9_+/-]*) (\d{2}:\d{2}), ([A-Za-z0-9+:-]+)\)$/

const atSecond = (at: Date): string => at.toISOString().replace(/\.\d{3}Z$/, 'Z')

interface LocalReading {
  local: string
  date: string
  abbrev: string
}

function reading(dt: Date, zone: string): LocalReading {
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short',
    }).formatToParts(dt)
  } catch {
    throw new Error(`timestruct: unknown zone "${zone}"; expected an IANA name like ${DEFAULT_ZONE}`)
  }
  const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? ''
  const hour = get('hour').padStart(2, '0')
  const minute = get('minute').padStart(2, '0')
  const date = `${get('year')}-${get('month').padStart(2, '0')}-${get('day').padStart(2, '0')}`
  return { local: `${hour}:${minute}`, date, abbrev: get('timeZoneName') || 'unknown' }
}

export function isZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** The current instants' clock. A caller that cannot read one passes `unknown`. */
export function now(): Date {
  return new Date()
}

export function stamp(at: Date = now(), zone: string = DEFAULT_ZONE): string {
  if (Number.isNaN(at.getTime())) throw new Error('timestruct: stamp needs a real instant, got an invalid Date')
  const instant = new Date(`${atSecond(at)}`)
  const { local, abbrev } = reading(instant, zone)
  return `${atSecond(instant)} (${zone} ${local}, ${abbrev})`
}

/**
 * Read a stamp back, or refuse it.
 *
 * The halves are checked against each other: a stamp whose local reading does
 * not match its instant in its own zone is refused, because that is exactly the
 * record that looks authoritative and is not. Round-tripping is what makes "one
 * wire format" a property rather than an aspiration.
 */
export function parseStamp(text: string): Stamp | null {
  const match = STAMP_RE.exec(text.trim())
  if (!match) return null
  const [, instantText, zone, local, abbrev] = match
  if (!instantText || !zone || !local || !abbrev) return null
  if (!isZone(zone)) return null
  const instant = new Date(instantText)
  if (Number.isNaN(instant.getTime()) || atSecond(instant) !== instantText) return null
  const actual = reading(instant, zone)
  if (actual.local !== local) return null
  return { instant, zone, local, date: actual.date, abbrev, text: `${instantText} (${zone} ${local}, ${abbrev})` }
}

/** Why a stamp cannot be trusted, named, or `null` when it can. */
export function stampProblem(text: unknown): string | null {
  if (typeof text !== 'string' || !text.trim()) return 'wall is missing'
  if (INSTANT_RE.test(text.trim())) return 'wall has no local half; a bare instant is not the two-half format'
  const match = STAMP_RE.exec(text.trim())
  if (!match) return 'wall is not the two-half format'
  const zone = match[2] ?? ''
  if (!isZone(zone)) return `wall names zone "${zone}", which is not an IANA zone`
  if (!parseStamp(text)) return `wall halves disagree: ${zone} does not read ${match[3]} at ${match[1]}`
  return null
}
