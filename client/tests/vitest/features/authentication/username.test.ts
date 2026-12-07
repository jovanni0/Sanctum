import { expect   } from "vitest"
import { it       } from "vitest"
import { Username } from "#lib/features/authentication/username.ts"



it.each([
    { length: Username.min_length - 1, reason: "too-short", input: "a".repeat(Username.min_length - 1) },
    { length: Username.max_length + 1, reason: "too-long",  input: "a".repeat(Username.max_length + 1) },
])("a $length-character username fails with \"$reason\"", ({ input, reason }) =>
{
    const result = Username.parse(input)

    expect(result).toEqual({ kind: "invalid", reason })
})


it.each([
    { length: Username.min_length, input: "a".repeat(Username.min_length) },
    { length: Username.max_length, input: "a".repeat(Username.max_length) },
])("a $length-character username is accepted", ({ input }) =>
{
    const result = Username.parse(input)

    expect(result.kind).toBe("valid")
})


it("an empty username fails with \"too-short\"", () =>
{
    const result = Username.parse("")

    expect(result).toEqual({ kind: "invalid", reason: "too-short" })
})


it("a username with \"_\" is accepted", () =>
{
    const result = Username.parse("test_1")

    expect(result.kind).toBe("valid")
})


it.each([
    { description: "a disallowed symbol", value: "@" },
    { description: "a plus",              value: "+" },
    { description: "an apostrophe",       value: "'" },
    { description: "a dot",               value: "." },
    { description: "a hyphen",            value: "-" },
    { description: "an uppercase letter", value: "A" },
    { description: "a non-ASCII letter",  value: "é" },
    { description: "an emoji",            value: "😀" },
    { description: "whitespace",          value: " " },
])("a username with $description fails with \"illegal-character\"", ({ value }) =>
{
    const result = Username.parse(`test${value}123`)

    expect(result).toEqual({ kind: "invalid", reason: "illegal-character" })
})


it("a username that is both too short and has an illegal character fails with \"illegal-character\"", () =>
{
    const result = Username.parse("@2")

    expect(result).toEqual({ kind: "invalid", reason: "illegal-character" })
})


it("a valid username is returned unchanged", () =>
{
    const input  = "test_01"
    const result = Username.parse(input)

    expect(result).toEqual({ kind: "valid", value: input })
})
