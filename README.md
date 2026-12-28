# timestruct

One timestamp, two halves, and a clock that names itself.

Agents and humans keep different clocks and each treats its own as the truth. This project is the
refusal to let two clocks claim the same fact: a wire format, a logical order, and a linter that
rejects a record whose provenance is missing.

Site: <https://timestruct.creadev.org>. Docs: <https://docs.creadev.org/timestruct>.
On npm: <https://www.npmjs.com/package/timestruct>. Built by [Creadev.org](https://creadev.org).

## The dilation it was written for

Same evening, same agent, four answers to "what time is it":

| source | said | where it comes from |
| --- | --- | --- |
| a task store's rule | `2026-12-21` | a validator naming log files for "today" |
| the session prompt | `2026-12-23T21:53` | baked in when the conversation was created |
| `date -u` in the sandbox | `2026-12-27T11:05Z` | the container's clock |
| the human | "4:09 EST", "6:09 EST" | a timezone, with daylight saving |

Six days of spread, and every one of them was authoritative from where it sat. Not a speed problem -
a reconciliation problem.

## Three words, one coat

- **ML epoch** - one pass over a dataset. Nothing here trains anything.
- **Unix epoch** - the origin of a timestamp. About representation only.
- **Our epoch** - one scheduled conversation, one unit of effort. A unit of *work*, not of time. Its
  duration varies by an order of magnitude and that is fine, as long as it is never compared to a clock.

"Epoch 2 finished at 09:41" is the bug in one sentence: it reads like a schedule and is a sequence number.

## The rules

1. **Ordering is logical, never temporal.** `mono` counts; wall clock is metadata for humans, never a
   tiebreaker and never a sort key.
2. **One wire format, both halves.** `2026-12-27T11:24:07Z (America/New_York 06:24, EST)` - instant and
   local reading together, so neither side converts in its head.
3. **Every record names its clock.** `(value, source, skew)`, or it is a rumour.
4. **Never infer "now" from context.** A prompt date is a creation time. Ask a tool; if you cannot,
   write `unknown` - more useful than a confident stale hour.
5. **Measure the deviance.** Skew past a minute is logged with the record, past an hour is refused.
6. **Human times are constraints, machine times are facts.** "Until 6:09 EST" converts to an instant
   once, at the start; every later comparison uses the instant.

## The package

`timestruct` - TypeScript, no dependencies, `Intl` for the zone database:

```ts
import { MonoTick, lint, record, refusals, stamp, parseStamp } from 'timestruct'

const tick = new MonoTick('.tick')                 // write, fsync, atomic rename
const r = record({ kind: 'tick', clock: 'sandbox:date -u', tick: tick.next() })
r.wall                                             // 2026-12-27T11:24:07Z (America/New_York 06:24, EST)

parseStamp(r.wall)?.local                          // 06:24 - the halves are checked against each other
parseStamp(r.wall)?.date                           // 2026-12-27 - the day in that zone, not the UTC one
refusals(lint([r]))                                // [] - or the reasons it cannot be trusted
```

```sh
npm i timestruct            # https://www.npmjs.com/package/timestruct
timestruct stamp --zone Asia/Kolkata --at 2026-12-27T11:24:07Z
timestruct parse "2026-12-27T11:24:07Z (America/New_York 06:24, EST)"
timestruct lint records.jsonl            # exits 1 on a record it refuses
timestruct selftest
```

`lint` refuses exactly what cannot be trusted: no clock source, a wall stamp
that is not both halves, halves that disagree with each other, a counter that
does not advance (or is used twice), and a measured skew past an hour. A skew
past a minute is carried as a warning. A `clock` of `unknown` passes: a record
that says it does not know is more useful than a confident stale hour.

Reading a stamp back is what makes "one wire format" a property rather than an
aspiration. `parseStamp` refuses `2026-12-27T11:24:07Z (America/New_York 13:24,
EST)` - the record that looks authoritative and is not - and it refuses a bare
instant, which is a different format and not a shorter one. Half-hour zones
(`Asia/Kolkata 16:54, GMT+5:30`) and DST boundaries are in the test suite
because a format that only handles the zones its author lives in is not a
format.

## The reference implementation (Python)

`timestruct.py`, standard library only, kept as the readable statement of the
rules:

```python
from timestruct import stamp, record, lint, MonoTick, skew

t = MonoTick(".tick")
r = record("tick", "sandbox:date -u", t.next())
print(r["wall"])
print(lint([r]))
```

```sh
python3 timestruct.py        # selftest: a good record, a missing clock, a backwards counter, a 2h skew
```

## Install

```sh
npm i timestruct
```

ESM, no runtime dependencies, `Intl` for the zone database. `import` works on Node 20+;
`require()` works on Node 20.19+/22.12+ (the `require(esm)` floor, which is why `engines` says so).
Types ship with the package and resolve under `strict` + `nodenext`.

The registry tarball is the same bytes the GitHub release attaches, so a pinned install from the
release works when the registry is not what you want:

```sh
npm i https://github.com/dhaupin/timestruct/releases/download/v1.0.1/timestruct-1.0.1.tgz
```

The spec, the rules and the reasoning live at [docs.creadev.org/timestruct](https://docs.creadev.org/timestruct/);
they are not in the tarball, because a package that ships its website is a package carrying
someone else's fonts.

## Status

`1.0.1`: the wire format, a counter that survives a crash, the linter, and a CLI - 31 tests, no
runtime dependencies, and the Python reference kept beside it. The landed half is this repo's shell:
the docs lane, the landing, and the publish ladder.

The API is frozen here. `1.0.1` is the first OIDC cut: the ladder publishes from a tag with no token
anywhere, and the registry artifact carries a provenance attestation naming this repository and this
workflow. `stamp`/`parseStamp`/`record`/`lint`/`MonoTick` keep their shapes from here on, and
`Stamp.date` arrived before the freeze because the first consumer needed the day, not the instant.

`@creadev.org/tasks` is the first intended consumer: a task row's `updated` wants the date half of a
stamp rather than `new Date().toISOString().slice(0, 10)`, which is the UTC day and names no clock; a
claim's lease wants a tick count that is not measured by the clock it is policing. Both are exercised
against the published packages, not against a fixture.
