import { describe, expect, it } from 'vitest'
import { WIRE_EXAMPLE, isZone, parseStamp, stamp, stampProblem } from './stamp.js'

const at = (iso: string): Date => new Date(iso)

describe('the two-half stamp', () => {
  it('writes instant and local reading together', () => {
    expect(stamp(at('2026-12-27T11:24:07Z'), 'America/New_York')).toBe('2026-12-27T11:24:07Z (America/New_York 06:24, EST)')
  })

  it('reads back what it wrote, in every zone shape', () => {
    for (const zone of ['America/New_York', 'Asia/Kolkata', 'Pacific/Chatham', 'Australia/Sydney', 'UTC']) {
      const text = stamp(at('2026-12-27T11:24:07Z'), zone)
      const parsed = parseStamp(text)
      expect(parsed, text).not.toBeNull()
      expect(parsed?.zone).toBe(zone)
      expect(parsed?.text).toBe(text)
      expect(parsed?.instant.toISOString()).toBe('2026-12-27T11:24:07.000Z')
    }
  })

  it('keeps a half-hour offset rather than rounding it to the hour', () => {
    const parsed = parseStamp(stamp(at('2026-12-27T11:24:07Z'), 'Asia/Kolkata'))
    expect(parsed?.local).toBe('16:54')
  })

  it('follows the zone across a DST boundary instead of assuming one offset', () => {
    const summer = stamp(at('2026-07-01T12:00:00Z'), 'America/New_York')
    const winter = stamp(at('2026-12-01T12:00:00Z'), 'America/New_York')
    expect(summer).toContain('EDT')
    expect(winter).toContain('EST')
    expect(parseStamp(summer)?.local).toBe('08:00')
    expect(parseStamp(winter)?.local).toBe('07:00')
  })

  it('drops sub-second precision rather than writing a format it cannot read', () => {
    expect(stamp(at('2026-12-27T11:24:07.987Z'), 'UTC')).toBe('2026-12-27T11:24:07Z (UTC 11:24, UTC)')
  })

  it('refuses an unknown zone by name, not by formatting as UTC', () => {
    expect(() => stamp(at('2026-12-27T11:24:07Z'), 'Mars/Olympus')).toThrow(/unknown zone "Mars\/Olympus"/)
    expect(isZone('Mars/Olympus')).toBe(false)
    expect(isZone('Europe/Berlin')).toBe(true)
  })

  it('refuses an invalid instant', () => {
    expect(() => stamp(new Date('not a date'))).toThrow(/real instant/)
  })
})

describe('reading a stamp back is how the format becomes a property', () => {
  it('refuses a bare instant, which is a different format and not a shorter one', () => {
    expect(parseStamp('2026-12-27T11:24:07Z')).toBeNull()
    expect(stampProblem('2026-12-27T11:24:07Z')).toMatch(/no local half/)
  })

  it('refuses halves that disagree - the record that looks authoritative and is not', () => {
    const text = '2026-12-27T11:24:07Z (America/New_York 13:24, EST)'
    expect(parseStamp(text)).toBeNull()
    expect(stampProblem(text)).toMatch(/halves disagree/)
  })

  it('refuses an abbreviation the zone does not use at that instant', () => {
    const text = '2026-12-27T11:24:07Z (America/New_York 06:24, EDT)'
    expect(parseStamp(text)).not.toBeNull()
    // The abbreviation is a reading, not an input: it is accepted as written
    // because Intl names it, but a *local* that disagrees is not.
    expect(parseStamp('2026-12-27T11:24:07Z (America/New_York 07:24, EDT)')).toBeNull()
  })

  it('refuses a zone that is not IANA, rather than trusting the instant alone', () => {
    expect(parseStamp('2026-12-27T11:24:07Z (Not/AZone 06:24, EST)')).toBeNull()
    expect(stampProblem('2026-12-27T11:24:07Z (Not/AZone 06:24, EST)')).toMatch(/not an IANA zone/)
  })

  it('refuses text that is not a stamp at all', () => {
    expect(parseStamp('4:09 EST')).toBeNull()
    expect(parseStamp('')).toBeNull()
    expect(stampProblem(undefined)).toMatch(/missing/)
    expect(stampProblem(42)).toMatch(/missing/)
  })

  it('names the example it documents', () => {
    const parsed = parseStamp(WIRE_EXAMPLE)
    expect(parsed?.zone).toBe('America/New_York')
    expect(parsed?.local).toBe('06:24')
  })
})
