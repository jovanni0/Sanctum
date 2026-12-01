import { expect   } from "vitest"
import { it       } from "vitest"
import { Username } from "#lib/features/authentication/username.ts"



it.each([
    { length: Username.MIN_LENGTH - 1, reason: "too-short", input: "a".repeat(Username.MIN_LENGTH - 1) },
    { length: Username.MAX_LENGTH + 1, reason: "too-long",  input: "a".repeat(Username.MAX_LENGTH + 1) },
])(`a $length-character username fails with "$reason"`, ({ input, reason }) =>
{
    const result = Username.parse(input)

    expect(result).toEqual({ kind: "invalid", reason })
})


it.each([
    { length: Username.MIN_LENGTH, input: "a".repeat(Username.MIN_LENGTH) },
    { length: Username.MAX_LENGTH, input: "a".repeat(Username.MAX_LENGTH) },
])("a $length-character username is accepted", ({ input }) =>
{
    const result = Username.parse(input)

    expect(result.kind).toBe("valid")
})


it(`an empty username fails with "too-short"`, () =>
{
    const result = Username.parse("")

    expect(result).toEqual({ kind: "invalid", reason: "too-short" })
})


it.each(['_', '+', "'", '.', '-'])
(`a username with allowed symbol %s is accepted`, (symbol) =>
{
    const result = Username.parse(`test${symbol}`)

    expect(result.kind).toBe("valid")
})


it.each([
    { description: "a disallowed symbol", value: "@" },
    { description: "a non-ASCII letter",  value: "é" },
    { description: "an emoji",            value: "😀" },
    { description: "whitespace",          value: " " },
])(`a username with $description fails with "illegal-character"`, ({ value }) =>
{
    const result = Username.parse(`test${value}123`)

    expect(result).toEqual({ kind: "invalid", reason: "illegal-character" })
})


it(`a username that is both too short and has an illegal character fails with "illegal-character"`, () =>
{
    const result = Username.parse(`@2`)

    expect(result).toEqual({ kind: "invalid", reason: "illegal-character" })
})


it(`a valid username is returned unchanged, including its case`, () =>
{
    const input  = "TeSt"
    const result = Username.parse(input)

    expect(result).toEqual({ kind: "valid", value: input })
})
