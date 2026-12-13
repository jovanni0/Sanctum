import { it }     from "vitest"
import { expect } from "vitest"
import { Dates }  from "#lib/core/dates.ts"



const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR   = 60 * MINUTE
const DAY    = 24 * HOUR
const NOW    = new Date("2026-01-01T00:00:00Z")
const at     = (ms: number): string => new Date(NOW.getTime() + ms).toISOString()



it.each([
    [30 * SECOND,              "in 30 seconds"],
    [2 * MINUTE - SECOND,      "in 119 seconds"],
    [2 * MINUTE,               "in 2 minutes"],
    [2 * HOUR - MINUTE,        "in 119 minutes"],
    [2 * HOUR,                 "in 2 hours"],
    [48 * HOUR - MINUTE,       "in 47 hours"],
    [48 * HOUR,                "in 2 days"],
])("%d ms ahead reads \"%s\"", (ms, expected) =>
{
    expect(Dates.timeUntil(at(ms), NOW)).toBe(expected)
})


it("a past date reads as \"ago\"", () =>
{
    expect(Dates.timeAgo(at(-3 * HOUR), NOW)).toBe("3 hours ago")
})
