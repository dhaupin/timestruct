Agents and humans keep different clocks, and each one treats its own as the truth. These six rules are the refusal to let two clocks claim the same fact.

## 1. Ordering is logical, never temporal

`mono` counts. Wall clock is metadata for humans: never a tiebreaker, never a sort key. Two machines that disagree about the hour still agree about the order, because neither of them is asked.

## 2. One wire format, both halves

```text
2026-12-27T11:24:07Z (America/New_York 06:24, EST)
```

Instant and local reading together, so neither side converts in its head. Writing a format you cannot read is how "epoch 2 finished at 09:41" happens, so the package ships the reader: `parseStamp` checks the halves against each other and refuses a stamp whose local reading is not what its instant is in its own zone.

A bare instant is a different format, not a shorter one.

## 3. Every record names its clock

`(value, source, skew)`, or it is a rumour. The source is a name - `sandbox:date -u`, `human:4:09 EST`, `unknown` - and `unknown` is a legitimate answer. A record that says it does not know beats a confident stale hour.

## 4. Never infer "now" from context

A prompt date is a creation time, not a clock. Ask a tool. If you cannot, write `unknown`.

## 5. Measure the deviance

Skew past a minute is logged with the record. Skew past an hour is refused, because at that distance the stamp is not a measurement, it is a guess with a timestamp on it.

## 6. Human times are constraints, machine times are facts

"Until 6:09 EST" converts to an instant once, at the start. Every later comparison uses the instant, not the sentence.

---

## What the linter refuses

| code | when |
| --- | --- |
| `no-clock` | the record does not name its clock |
| `wall-missing` | there is no stamp |
| `wall-malformed` | the stamp is not two halves |
| `wall-inconsistent` | the two halves disagree |
| `mono-backwards` | the counter does not advance past the previous record |
| `mono-duplicate` | the counter value was already used |
| `skew-refused` | measured skew past an hour |
| `skew-warn` | measured skew past a minute - carried, not refused |

Everything else is style, and style is not this tool's business.
