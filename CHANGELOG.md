# Changelog

All notable changes to timestruct.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), [SemVer](https://semver.org/).

An entry is a file in `changelog.d/` - a `### <type>` heading and at least one bullet - not a line under `[Unreleased]`. One append point makes every second PR conflict on the same lines, so entries are files and `coreforge release cut <version>` folds them into the section it dates.

## [Unreleased]

## [1.0.6] - 2026-12-28

`1.0.0` through `1.0.5` will never be on npm, and none of them ever were ours: the name carries
their `time` entries (2019-11-30 to 2019-12-08) from a previous owner, every one of those
versions unpublished since. npm keeps the record of a version that existed and refuses to
publish it again, so the freeze takes the first free number in the line. The tree is the same
as it would have been at `1.0.0`; only the version moved.

### Added
- `Stamp.date`: the calendar day in the stamp's own zone (`YYYY-MM-DD`), next to `local` and `abbrev`.
- The date a bare instant yields is the UTC one, which is the previous day for a New Yorker every evening; the stamp's date half is the one that knows which clock it is.
- The consumer contract, tested rather than described: a pairing suite runs the published tarballs of `timestruct` and `@creadev.org/tasks` together and asserts that a stamp's date half fills a `YYYY-MM-DD` cell, that a whole stamp in that cell is refused `bad-date` by both the parser and the CLI, that a stale clock is `skew-refused`, and that ticks order claims across a wall-clock jump.

### Changed
- The API is frozen at 1.0.0: `stamp`, `parseStamp`, `stampProblem`, `record`, `lint`, `refusals`, `MonoTick` and the CLI keep their shapes.
- `Stamp.date` lands before the freeze - `YYYY-MM-DD` in the stamp's own zone, from the same `Intl` reading that validates the local half.
- Releases publish through npm Trusted Publishing (OIDC) from `publish.yml`, so the registry artifact carries a provenance attestation. No publish token exists in this repo.
- The toolchain moved under the frozen API: TypeScript 7.1 (emits the shipped `dist/`), vitest 5.1, `@types/node` 26, packstruct 1.2.

## [0.9.0] - 2026-12-28

### Added
- `stamp`, `parseStamp` and `stampProblem`: the two-half wire format `2026-12-27T11:24:07Z (America/New_York 06:24, EST)`, and a reader that refuses a stamp whose local reading is not what its instant is in its own zone.
- Half-hour zones (`Asia/Kolkata 16:54, GMT+5:30`) and DST boundaries are in the tests, because a format that only handles its author's zone is not a format.
- `MonoTick`: a crash-safe counter - write, fsync, atomic rename - so order never depends on a clock.
- `record`, `lint` and `refusals`: records that name their clock source, and the refusal codes `no-clock`, `wall-missing`, `wall-malformed`, `wall-inconsistent`, `mono-backwards`, `mono-duplicate`, `skew-refused` and `skew-warn`.
- `timestruct` CLI: `stamp`, `parse`, `lint` (exits 1 on a refused record) and `selftest`.
- `timestruct.py`: the Python reference implementation, standard library only, with its own selftest.
- The coreforge shell: identity in `site.config.js`, the docs lane, the publish lane, and the staging-to-main sync - 52 gates, 0 fail.
- `docs/spec.md`: the rules, the dilation table this exists for, the refusal codes, and the adoption snippet.
- A landing at `timestruct.creadev.org`: the wire format as the artifact, three claims, and the six rules.
- `web/src/shared/why.md` and `web/src/shared/rules.md` as the single copy of the argument, projected into the docs half by `coreforge sync` so the landing and the reference cannot drift.

### Fixed
- `timestruct --version` printed a literal `0.1.0` instead of the packaged version, so it would have read 0.1.0 through a 0.9.0 tarball.
- `--help`, `-h` and `help` print usage; `stamp --help` used to write a stamp instead of explaining itself.
- `prepack` builds the library, so a tarball packed from a clean clone cannot ship an empty `dist/`.
- `files` ships what the package is - `dist`, the three docs pages that are timestruct's, the Python reference - instead of the whole Jekyll site and the tests.

## [0.1.0]

- Initial site, stamped from the coreforge shell.
