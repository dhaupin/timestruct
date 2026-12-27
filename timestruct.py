#!/usr/bin/env python3
"""timestruct - one timestamp, two halves, and a clock that names itself.

The rule this file exists to enforce: ordering is logical, never temporal. So every record
carries a monotonic counter for order and a wall stamp for humans, and the wall stamp names
the clock that produced it, because an unlabelled timestamp is a rumour.
"""
import json, os, tempfile, time
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

WIRE = "%Y-%m-%dT%H:%M:%SZ"
SKEW_WARN, SKEW_REFUSE = 60, 3600


def now():
    return datetime.now(timezone.utc)


def stamp(dt=None, zone="America/New_York"):
    """2026-12-27T11:05:00Z (America/New_York 06:05, EST) - instant and local reading together."""
    dt = (dt or now()).astimezone(timezone.utc).replace(microsecond=0)
    z = dt.astimezone(ZoneInfo(zone))
    return f"{dt.strftime(WIRE)} ({zone} {z.strftime('%H:%M')}, {z.tzname()})"


def skew(probe_utc, reference_utc=None):
    """Seconds that a clock disagreed with the reference, signed."""
    ref = reference_utc or now()
    return (probe_utc - ref).total_seconds()


class MonoTick:
    """A counter that survives a crash: increment, then atomically replace."""

    def __init__(self, path):
        self.path = path
        self.n = 0
        if os.path.exists(path):
            with open(path) as f:
                self.n = int(f.read().strip() or 0)

    def next(self):
        self.n += 1
        d = os.path.dirname(self.path) or "."
        fd, tmp = tempfile.mkstemp(dir=d)
        with os.fdopen(fd, "w") as f:
            f.write(str(self.n))
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, self.path)
        return self.n


def record(kind, clock_source, tick=None, zone="America/New_York", **extra):
    return {"mono": tick, "wall": stamp(zone=zone), "kind": kind,
            "clock": clock_source, **extra}


def lint(records, tick_key="mono"):
    """Refuse what cannot be trusted: no clock, order that goes backwards, skew too large."""
    problems, last = [], -1
    for i, r in enumerate(records):
        if not r.get("clock"):
            problems.append(f"record {i}: no clock source")
        w = r.get("wall", "")
        if not w.endswith("Z)") and " (" not in w:
            problems.append(f"record {i}: wall is not the two-half format")
        m = r.get(tick_key)
        if m is not None:
            if m <= last:
                problems.append(f"record {i}: mono {m} does not advance past {last}")
            last = m
        sk = r.get("skew_s")
        if sk is not None and abs(sk) > SKEW_REFUSE:
            problems.append(f"record {i}: clock off by {sk:.0f}s - refused")
    return problems


def selftest():
    t = MonoTick("/tmp/.timestruct_tick")
    a = record("tick", "sandbox:date -u", t.next(), note="first")
    b = record("tick", "sandbox:date -u", t.next(), note="second")
    assert lint([a, b]) == [], lint([a, b])
    bad = record("tick", "", None)                      # no clock source
    assert "no clock source" in lint([bad])[0]
    back = record("tick", "sandbox", 1)
    assert any("does not advance" in p for p in lint([a, back]))
    far = record("tick", "sandbox", 99, skew_s=7200)
    assert any("refused" in p for p in lint([far]))
    print("selftest ok")
    print(" ", a["wall"])
    print(" ", stamp(now(), "Australia/Sydney"))


if __name__ == "__main__":
    selftest()
