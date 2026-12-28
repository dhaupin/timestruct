---
permalink: discussions/announcing-v1.0.6/
layout: default
title: Announcing timestruct v1.0.6
description: The shapes are frozen, the cut runs from a tag with no token, and the first consumer's test suite decided what landed before the freeze.
version: 1.0.6
---

# timestruct 1.0.6

A format earns a 1.0 by being useful to something other than its author. This one now has a consumer
under test, and that test found a gap before the freeze rather than after it. That is the whole
story of this release.

## What the freeze means

`stamp`, `parseStamp`, `stampProblem`, `record`, `lint`, `refusals`, `MonoTick` and the CLI keep
their shapes from here. A changed return type becomes a release note, not a version bump you discover
on install.

The wire format does not move, and neither does the refusal set: `no-clock`, `wall-missing`,
`wall-malformed`, `wall-inconsistent`, `mono-backwards`, `mono-duplicate`, `skew-refused`,
`skew-warn`. A code that refuses today goes on refusing; a record a linter accepted yesterday is not
quietly rejected today.

## The one addition, and why it beat the freeze

`Stamp.date` - the calendar day in the stamp's own zone, `YYYY-MM-DD`, sitting beside `local` and
`abbrev`.

It exists because the first consumer is a task store whose `updated` cell is a date cell. The only
date such a store can produce on its own is `new Date().toISOString().slice(0, 10)`, which answers
the UTC day. At `01:30Z` that is already tomorrow for anyone in New York, while the human filing the
task is having dinner on the 27th. The stamp already knew the zone and the local reading; the day is
the same three facts, so the reader derives it instead of asking every consumer to re-implement
`Intl`.

```text
2026-12-28T01:30:00Z (America/New_York 20:30, EST)  ->  date: 2026-12-27
```

## What the pairing test proved

The suite runs the published tarballs of `timestruct` and `@creadev.org/tasks` together, with the
real CLI in child processes over real stores:

- a stamp's date half fills a `YYYY-MM-DD` cell and the store validates it;
- the whole stamp in that cell is refused `bad-date`, by the parser and by the CLI, both;
- a clock six days stale is `skew-refused`, so the row dated from it never lands;
- two claims at one instant still order by `mono`, and a tick used twice is `mono-duplicate`;
- a key is an allocation bucket; the record beside it is where time goes.

## The cut itself

`1.0.6` is the first release published by npm Trusted Publishing from `publish.yml`. No publish
token exists in this repository or in its secrets; the workflow exchanges a GitHub OIDC identity for
the right to publish this one package, and the registry artifact carries a provenance attestation
naming this repository and this workflow. The tag drives the ladder end to end: publish, cut the GH
release from the changelog's own section, then verify that the registry artifact, the attached asset,
and the tag all agree.

## What this release is not

It is not `1.0.0` either, and the reason is registry history rather than design. That number, and
`1.0.1` through `1.0.5` with it, were published in 2019 by a previous owner of this name and
unpublished since. npm keeps the record of a version that existed and refuses to publish it again,
so the freeze takes the first free number in the line. The tree is the same one `1.0.0` would have
carried; only the version moved, and the changelog says why where the version is.

It is not a clock. A stamp cannot repair a machine whose clock is six days off; it can only make the
deviance visible, measurable, and attributable - and then let a policy refuse it.

## Install

```sh
npm i timestruct
```
