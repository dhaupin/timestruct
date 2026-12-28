One evening, one agent, four answers to "what time is it", and six days of spread between them. Every one of those answers was authoritative from where it sat, which is the whole problem.

| source | said | where it comes from |
| --- | --- | --- |
| a task store's rule | `2026-12-21` | a validator naming log files for "today" |
| the session prompt | `2026-12-23T21:53` | baked in when the conversation was created |
| `date -u` in the sandbox | `2026-12-27T11:05Z` | the container's clock |
| the human | "4:09 EST", "6:09 EST" | a timezone, with daylight saving |

This is not a speed problem. It is a reconciliation problem: four sources, each internally consistent, none of them comparable without knowing which clock produced it.

## Three words, one coat

- **ML epoch** - one pass over a dataset. Nothing here trains anything.
- **Unix epoch** - the origin of a timestamp. A question of representation only.
- **Our epoch** - one scheduled conversation, one unit of effort. A unit of *work*, not of time. Its duration varies by an order of magnitude and that is fine, as long as it is never compared to a clock.

"Epoch 2 finished at 09:41" is the bug in one sentence: it reads like a schedule and is a sequence number.

## What a stamp buys

A stamp that carries its own clock name turns that table into something you can act on. The record that says `2026-12-27T11:24:07Z (America/New_York 06:24, EST)` and `sandbox:date -u` can be checked, ordered, and argued with. The record that says `09:41` cannot be any of those things, and it looks equally confident.

## What it refuses to buy

Not correctness. A clock that is wrong is still wrong, and a stamp cannot fix it. What the format buys is *knowing*: a skew is measured and carried, a missing clock is a lint failure, and the order of records never depends on either.
