/**
 * Both sides of the `mono-null` entry in back.json.
 *
 * The old shape has to keep working while the entry is live, and the new shape
 * has to be the one this package writes - a proof that only checks the old half
 * would pass forever and let the tolerance outlive its reason.
 */
import { lint } from '../dist/record.js'
import { execFileSync } from 'node:child_process'

const wall = '2026-12-20T11:24:00Z (America/New_York 06:24, EST)'
const old = lint([{ kind: 'tick', clock: 'sandbox', wall, mono: null }])
const current = lint([{ kind: 'tick', clock: 'sandbox', wall, mono: 7 }])

const failures = []
if (old.length) failures.push(`the old shape is refused: ${JSON.stringify(old)}`)
if (current.length) failures.push(`the current shape is refused: ${JSON.stringify(current)}`)

// The producer side: the Python dialect must not write `"mono": null` any more,
// or the tolerance has no end and this entry can never be retired. Asked of the
// module rather than of its source, because the source talks about the shape it
// no longer writes.
const py = execFileSync(
  'python3',
  ['-c', 'import json, timestruct; print(json.dumps(timestruct.record("tick", "sandbox")))'],
  { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' },
)
if ('mono' in JSON.parse(py)) failures.push(`timestruct.py still writes a mono: ${py.trim()}`)

if (failures.length) {
  for (const failure of failures) console.error(`mono-null: ${failure}`)
  process.exit(1)
}
console.log('mono-null: old shape accepted, current shape accepted, python writes no null')
