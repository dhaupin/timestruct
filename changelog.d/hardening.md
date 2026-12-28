### Fixed

- `MonoTick` stops at the largest exact integer instead of stalling. Past `2^53 - 1`, `next()` returned the number it had just handed out - the counter looked alive and never advanced - and a counter file past that limit is now refused on read, the way a non-numeric one already was.
- `record()` no longer lets a caller's extra keys replace the halves it writes. `record({ kind, clock, wall: '1999-01-01T00:00:00Z (UTC 00:00, UTC)' })` used to keep the caller's wall instead of the clock's; `wall`, `clock`, `kind`, `mono` and `skew_s` are now derived, never supplied.
- `lint()` checks `skew_s` by value. A skew that arrived from JSON as `"7200"`, or as `NaN`, passed as "no skew measured" and skipped the threshold entirely; it is now refused. A `mono` that is not a whole number is refused as `mono-malformed` (it was reported as `mono-backwards`), and a record with no `kind` is refused as `no-kind`, the same way one with no `clock` already was.
- `stamp()` refuses an instant the wire format cannot carry. Year 275760 serialised as `+275760-09-13T00:00:00Z`, which this module's own reader rejects, so it wrote a stamp it could not read back.
- `parseStamp()` corrects the abbreviation instead of copying it. A stamp claiming `EDT` on a December instant used to hand back `EDT`; the returned `abbrev` and `text` are now the reading the zone actually has at that instant, so a wrong half cannot travel on as if it were measured. A stamp whose *local* reading disagrees is still refused.
- `timestruct.py` writes a record without `mono` when no tick was taken, instead of `"mono": null`, which the TypeScript linter refused. Its `lint` also matches the wall as a format rather than a substring, and refuses a missing kind and a skew that is not a number.

### Changed

- `lint()` reads `"mono": null` as an absent counter rather than a malformed one, because the Python dialect wrote that for records with no tick and those files are already on disk.
