---
permalink: discussions/
layout: default
title: Release Posts
description: Release posts for timestruct.
---

# Release posts

One post per release, named `announcing-vX.Y.Z.md`, living in `docs/discussions/` beside the changelog it summarizes. The raw markdown is the announcement: view source, copy, strip the frontmatter, post.

## The conventions

- One file per release, named after the version.
- Frontmatter carries `permalink`, `layout`, `title`, `description`, plus `version`; the permalink is `discussions/announcing-vX.Y.Z/` with the trailing slash.
- Write the post against the released version, not the dev tree.
- `npm run lint:docs` gates these pages like every other docs page.

## The index

Newest first by version. A row appears when its post does, and its live cell flips from
`staged - not on npm yet` to `<date> on npm` in the commit that publishes it.

| post | version | live |
| --- | --- | --- |
| [Announcing v1.0.6](/timestruct/discussions/announcing-v1.0.6/) | 1.0.6 | staged - not on npm yet |
| [Announcing v0.9.0](/timestruct/discussions/announcing-v0.9.0/) | 0.9.0 | 2026-12-28 on npm |

`check-discussion` refuses a post with no row, a row with no post, and a `live` cell that is neither a dated `on npm` nor `staged - not on npm yet`.
