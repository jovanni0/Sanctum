import { expect      } from "vitest"
import { it          } from "vitest"
import { DisplayName } from "#lib/features/authentication/display-name.ts"



it.each(["", " ", "   ", "\t\n"])("a blank display name (%j) fails with \"empty\"", (input) =>
{
    const result = DisplayName.parse(input)

    expect(result).toEqual({ kind: "invalid", reason: "empty" })
})


it.each([1, DisplayName.max_length])("a %i-character display name is accepted", (length) =>
{
    const result = DisplayName.parse("a".repeat(length))

    expect(result.kind).toBe("valid")
})


it(`a ${(DisplayName.max_length + 1).toString()}-character display name fails with "too-long"`, () =>
{
    const result = DisplayName.parse("a".repeat(DisplayName.max_length + 1))

    expect(result).toEqual({ kind: "invalid", reason: "too-long" })
})


it("an emoji made of several code points counts as one character", () =>
{
    const family = "👨‍👩‍👧"     // man, joiner, woman, joiner, girl: 8 UTF-16 units

    const result = DisplayName.parse("a".repeat(DisplayName.max_length - 1) + family)

    expect(result.kind).toBe("valid")
})


it.each([
    { input: "  Big Bad John  ",  expected: "Big Bad John" },
    { input: "Big   Bad John",    expected: "Big Bad John" },
    { input: "Big\tBad\nJohn",    expected: "Big Bad John" },
])("$input is normalized to \"$expected\"", ({ input, expected }) =>
{
    const result = DisplayName.parse(input)

    expect(result).toEqual({ kind: "valid", value: expected })
})


it("a decomposed accent is returned composed", () =>
{
    const result = DisplayName.parse("Jo\u0308hn")

    expect(result).toEqual({ kind: "valid", value: "J\u00F6hn" })
})


it.each([
    { description: "a null character",      value: "\u0000" },
    { description: "a bell character",      value: "\u0007" },
    { description: "a line separator",      value: "\u2028" },
    { description: "a paragraph separator", value: "\u2029" },
])("a display name with $description fails with \"illegal-character\"", ({ value }) =>
{
    const result = DisplayName.parse(`Big${value}John`)

    expect(result).toEqual({ kind: "invalid", reason: "illegal-character" })
})


it.each(["Ana-Maria", "Jöhn O'Brien", "李小龍", "Big Bad John 📚"])("%s is accepted unchanged", (input) =>
{
    const result = DisplayName.parse(input)

    expect(result).toEqual({ kind: "valid", value: input })
})
