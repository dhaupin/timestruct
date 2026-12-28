### Fixed

- `MonoTick` stops at the largest exact integer instead of stalling. Past `2^53 - 1`, `next()` returned the number it had just handed out - the counter looked alive and never advanced - and a counter file past that limit is now refused on read, the way a non-numeric one already was.
- `record()` no longer lets a caller's extra keys replace the halves it writes. `record({ kind, clock, wall: '1999-01-01T00:00:00Z (UTC 00:00, UTC)' })` used to keep the caller's wall instead of the clock's; `wall`, `clock`, `kind`, `mono` and `skew_s` are now derived, never supplied.
- `lint()` checks `skew_s` by value. A skew that arrived from JSON as `"7200"`, or as `NaN`, passed as "no skew measured" and skipped the threshold entirely; it is now refused. A `mono` that is not a whole number is refused as `mono-malformed` (it was reported as `mono-backwards`), and a record with no `kind` is refused as `no-kind`, the same way one with no `clock` already was.
- `stamp()` refuses an instant the wire format cannot carry. Year 275760 serialised as `+275760-09-13T00:00:00Z`, which this module's own reader rejects, so it wrote a stamp it could not read back.
- `parseStamp()` corrects the abbreviation instead of copying it. A stamp claiming `EDT` on a December instant used to hand back `EDT`; the returned `abbrev` and `text` are now the reading the zone actually has at that instant, so a wrong half cannot travel on as if it were measured. A stamp whose *local* reading disagrees is still refused.
- `timestruct.py` writes a record without `mono` when no tick was taken, instead of `"mono": null`, which the TypeScript linter refused. Its `lint` also matches the wall as a format rather than a substring, and refuses a missing kind and a skew that is not a number.

### Changed

- `MonoTick` is documented as one writer at a time. Two processes calling
  `next()` on one path read the same value and both write the next one, and a
  lock is the only cure; a store that hands numbers to parallel agents needs a
  reservation allocator (`@creadev.org/tasks`), not a file.
- `lint()` reads `"mono": null` as an absent counter rather than a malformed one, because the Python dialect wrote that for records with no tick and those files are already on disk.

- `MonoTick.next()` leaves no temporary file behind when the rename fails. The
  temporary was written, the rename threw, and `.timestruct-<pid>-<ms>.tmp`
  stayed in the directory next to the counter.
- `MonoTick` fsyncs the directory after the rename, so the rename itself is
  durable. Without it the bytes were on disk while the name could still point at
  the old number - the crash the class is named for.
- `MonoTick` names a directory where the counter should be, instead of passing
  up a raw `EISDIR` that describes the syscall rather than the mistake.

- `probes/` is committed: one case per hostile input this branch was hardened
  against, each asserting only the verdict. `npm run probes` runs it alone, and
  the unit suite includes it, so the next pass starts from the list instead of
  from a blank page.
- `back.json` registers the one compat shape this package carries - `mono: null`
  from the Python dialect - with a proof that runs both halves and the date it
  dies (2027-06-01). `backstruct check` gates it in CI, pinned and dev-only, so
  the package still has no runtime dependency.
