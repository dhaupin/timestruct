---
permalink: spec/
layout: default
title: The spec
description: Four rules, one wire format, and a linter that refuses a record whose provenance is missing.
---

# The spec

Agents and humans keep different clocks and each treats its own as the truth.
This page is the refusal to let two clocks claim the same fact.

## The dilation it was written for

Same evening, same agent, four answers to "what time is it":

| source | said | where it comes from |
| --- | --- | --- |
| a task store's rule | `2026-12-21` | a validator naming log files for "today" |
| the session prompt | `2026-12-23T21:53` | baked in when the conversation was created |
| `date -u` in the sandbox | `2026-12-27T11:05Z` | the container's clock |
| the human | "4:09 EST", "6:09 EST" | a timezone, with daylight saving |

Six days of spread, and every one of them was authoritative from where it sat.
Not a speed problem - a reconciliation problem.

## Three words, one coat

- **ML epoch** - one pass over a dataset. Nothing here trains anything.
- **Unix epoch** - the origin of a timestamp. About representation only.
- **Our epoch** - one scheduled conversation, one unit of effort. A unit of
  *work*, not of time. Its duration varies by an order of magnitude and that is
  fine, as long as it is never compared to a clock.

"Epoch 2 finished at 09:41" is the bug in one sentence: it reads like a schedule
and is a sequence number.

## The rules

1. **Ordering is logical, never temporal.** `mono` counts; wall clock is
   metadata for humans, never a tiebreaker and never a sort key.
2. **One wire format, both halves.** `2026-12-27T11:24:07Z (America/New_York
   06:24, EST)` - instant and local reading together, so neither side converts
   in its head.
3. **Every record names its clock.** `(value, source, skew)`, or it is a rumour.
4. **Never infer "now" from context.** A prompt date is a creation time. Ask a
   tool; if you cannot, write `unknown` - more useful than a confident stale
   hour.
5. **Measure the deviance.** Skew past a minute is logged with the record, past
   an hour is refused.
6. **Human times are constraints, machine times are facts.** "Until 6:09 EST"
   converts to an instant once, at the start; every later comparison uses the
   instant.

## The wire format

```text
2026-12-27T11:24:07Z (America/New_York 06:24, EST)
```

The instant is UTC, second precision. The parenthesised half is the zone name,
the local reading, and the abbreviation that zone uses at that instant. Reading
it back checks the halves against each other: a stamp whose local reading is not
what its instant is in its own zone is refused, because that is exactly the
record that looks authoritative and is not.

The reader also derives the calendar date in the stamp's zone. That date is not
on the wire - it is the same three facts - but a consumer that needs a date (a
task row, a log filename) must take it from the zoned half rather than from the
instant, because the UTC date is the wrong day for part of every evening in any
zone west of Greenwich.

Writing a format you cannot read is how "epoch 2 finished at 09:41" happens, so
the package ships the reader.

## What the linter refuses

| code | when |
| --- | --- |
| `no-clock` | the record does not name its clock |
| `wall-missing` | there is no stamp |
| `wall-malformed` | the stamp is not two halves (a bare instant is a different format, not a shorter one) |
| `wall-inconsistent` | the two halves disagree |
| `mono-backwards` | the counter does not advance past the previous record |
| `mono-duplicate` | the counter value was already used |
| `skew-refused` | measured skew past an hour |
| `skew-warn` | measured skew past a minute - carried, not refused |

A clock of `unknown` passes. Rule 4 says a record that says it does not know
beats a confident stale hour, so the linter cannot punish the honest case.

## Adopting it

```ts
import { MonoTick, lint, record, refusals } from 'timestruct'

const tick = new MonoTick('.tick')          // write, fsync, atomic rename
const r = record({ kind: 'tick', clock: 'sandbox:date -u', tick: tick.next() })
refusals(lint([r]))                          // [] - or the reasons it cannot be trusted
```

```sh
timestruct stamp --zone Asia/Kolkata --at 2026-12-27T11:24:07Z
timestruct lint records.jsonl     # exits 1 on a record it refuses
```

The counter is the part to copy even if you copy nothing else: a crash must
leave the old number or the new one, never a torn one, and a counter file
nobody can read must not be read as zero - zero is a number some older record
already used.
