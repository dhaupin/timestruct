---
permalink: discussions/announcing-v0.9.0/
layout: default
title: Announcing timestruct v0.9.0
description: A wire format, a crash-safe counter, and a linter for records whose provenance is missing - the first cut.
version: 0.9.0
---

# timestruct 0.9.0

One evening, one agent, four answers to "what time is it", six days apart. Every one of them was
authoritative from where it sat. That is the problem this release answers, and it answers it with a
format rather than a policy.

## What is in it

`stamp` writes both halves - the instant and the local reading, with the zone named:

```text
2026-12-27T11:24:07Z (America/New_York 06:24, EST)
```

`parseStamp` reads it back and refuses a stamp whose local reading is not what its instant is in its
own zone. That refusal is the point: the record that looks authoritative and is not is the one that
causes incidents, and it is the only record a human will not question.

`MonoTick` orders records with a counter that survives a crash - write, fsync, atomic rename - so
order never depends on a clock that may be wrong. `lint` refuses what cannot be trusted: no clock
source, a malformed or inconsistent stamp, a counter that does not advance, a skew past an hour. A
skew past a minute is carried with the record instead of discarded.

The CLI is the same code: `timestruct lint records.jsonl` exits non-zero so a commit that writes a
rumour cannot land quietly. `timestruct.py` is the reference implementation, standard library only,
kept readable on purpose.

## What this release is not

It is not 1.0. `0.9.0` is the manual cut - the first time these bytes exist outside the machine that
wrote them. `1.0.0` is the first cut from the tag-driven lane with no token anywhere, which is a
different claim about the process, not about the code.

It is also not a clock. A stamp cannot fix a machine whose clock is six days off; it can only make
the deviance visible, measurable, and attributable. That is all it was ever supposed to do.

## Install

```sh
npm i timestruct
```
