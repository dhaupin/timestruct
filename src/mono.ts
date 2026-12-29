/**
 * Ordering is logical, never temporal.
 *
 * A counter that survives a crash: increment, write a temporary file, fsync,
 * rename over the counter, fsync the directory. Rename is atomic, so a reader
 * sees either the old number or the new one, never a half-written one - which
 * matters because the number is the only thing in a record that is allowed to
 * order it. The directory fsync is what makes the rename itself durable; without
 * it the bytes are on disk and the name still points at the old number.
 *
 * One writer at a time. Two processes calling `next()` on the same path read the
 * same value and both write the next one, which is a duplicate, not a race this
 * class can win without a lock. A store that hands numbers to parallel agents
 * needs an allocator with a reservation (see `@creadev.org/tasks`), not a file.
 */

import { closeSync, fsyncSync, openSync, readFileSync, renameSync, unlinkSync, writeSync } from 'node:fs'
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
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'ENOENT') return 0
      // A raw `EISDIR` names the syscall, not the mistake; every other refusal
      // in this class says what the file is and what it should have been.
      if (code === 'EISDIR') throw new Error(`timestruct: ${path} is a directory, not a counter`)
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

  /**
   * The rename is durable only once the directory entry is on disk too. Windows
   * cannot open a directory to fsync it, and the rename is still atomic there,
   * so the failure is not an error.
   */
  private syncDir(): void {
    let fd: number | undefined
    try {
      fd = openSync(dirname(this.path), 'r')
      fsyncSync(fd)
    } catch {
      // best effort: the rename above already made the new value visible
    } finally {
      if (fd !== undefined) closeSync(fd)
    }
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
    try {
      renameSync(tmp, this.path)
    } catch (error) {
      // A rename that fails leaves the temporary behind, and the one file that
      // has to stay clean is the directory this counter lives in.
      try {
        unlinkSync(tmp)
      } catch {
        // already gone
      }
      throw error
    }
    this.syncDir()
    this.value_ = next
    return next
  }
}
