# timestruct

One timestamp, two halves, and a clock that names itself.

Agents and humans keep different clocks and each treats its own as the truth. This project is the
refusal to let two clocks claim the same fact: a wire format, a logical order, and a linter that
rejects a record whose provenance is missing.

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

## The reference implementation

`timestruct.py`, standard library only:

```python
from timestruct import stamp, record, lint, MonoTick, skew

t = MonoTick(".tick")                      # survives a crash: write, fsync, atomic replace
r = record("tick", "sandbox:date -u", t.next())
print(r["wall"])                           # 2026-12-27T11:24:07Z (America/New_York 06:24, EST)
print(lint([r]))                           # [] - or the reasons it cannot be trusted
```

```sh
python3 timestruct.py        # selftest: a good record, a missing clock, a backwards counter, a 2h skew
```

`lint` refuses exactly four things: no clock source, a wall stamp that is not both halves, a counter that
does not advance, and a skew beyond an hour. Everything else is style.

## Status

Sketch plus a working reference implementation and its selftest. Not published, no version number, no
dependency. The intent is to release through `coreforge`: it needs the repo's stamp and the workflow it
generates, and the linter above is the only thing that has to run. A CI check that fails a commit whose
records carry no clock source is the first useful automation, and it should be coreforge's to own rather
than this repo's.
