/**
 * Ordering is logical, never temporal.
 *
 * A counter that survives a crash: increment, write a temporary file, fsync,
 * rename over the counter. Rename is atomic, so a reader sees either the old
 * number or the new one, never a half-written one - which matters because the
 * number is the only thing in a record that is allowed to order it.
 */

import { closeSync, fsyncSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs'
import { dirname, join } from 'node:path'

export class MonoTick {
  readonly path: string
  private value_: number

  constructor(path: string) {
    this.path = path
    this.value_ = MonoTick.read(path)
  }

  private static read(path: string): number {
    let text: string
    try {
      text = readFileSync(path, 'utf8').trim()
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 0
      throw error
    }
    if (!text) return 0
    // A counter nobody can read is not zero: starting over would hand out a
    // number an older record already used, which breaks the one invariant.
    if (!/^\d+$/.test(text)) throw new Error(`timestruct: ${path} is not a counter ("${text.slice(0, 20)}"); refusing to reset it to 0`)
    const value = Number(text)
    // Past 2^53 `+ 1` is the same number, so `next()` would hand out the value
    // it already gave: the counter would look alive and never advance.
    if (!Number.isSafeInteger(value)) {
      throw new Error(`timestruct: ${path} holds ${text}, past the largest exact integer; refusing to count with it`)
    }
    return value
  }

  /** The last number handed out, without taking one. */
  get value(): number {
    return this.value_
  }

  next(): number {
    const next = this.value_ + 1
    if (!Number.isSafeInteger(next)) {
      throw new Error(`timestruct: ${this.path} cannot go past ${this.value_}; the next number is not exact`)
    }
    const tmp = join(dirname(this.path), `.timestruct-${process.pid}-${Date.now()}.tmp`)
    const fd = openSync(tmp, 'w')
    try {
      writeSync(fd, String(next))
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    renameSync(tmp, this.path)
    this.value_ = next
    return next
  }
}
