import { expect   }    from "vitest"
import { it       }    from "vitest"
import { NewPassword } from "#lib/features/authentication/new-password.ts"



it.each([
    { length: NewPassword.min_length - 1, reason: "too-short", input: "a".repeat(NewPassword.min_length - 1) },
    { length: NewPassword.max_length + 1, reason: "too-long",  input: "a".repeat(NewPassword.max_length + 1) },
])("a $length-character password fails with \"$reason\"", ({ input, reason }) =>
{
    const result = NewPassword.parse(input)

    expect(result).toEqual({ kind: "invalid", reason })
})


it.each([
    { length: NewPassword.min_length, input: "a".repeat(NewPassword.min_length) },
    { length: NewPassword.max_length, input: "a".repeat(NewPassword.max_length) },
])("a $length-character password is accepted", ({ input }) =>
{
    const result = NewPassword.parse(input)

    expect(result.kind).toBe("valid")
})


it.each([
    { description: "space",           character: " " },
    { description: "symbol",          character: "@" },
    { description: "non-ACII letter", character: "é" },
    { description: "emoji",           character: "😀" },
])("a password with $description is accepted", ({ character }) =>
{
    const result = NewPassword.parse(`password${character}`)

    expect(result.kind).toBe("valid")
})


it.each([
    { description: "surrounding space",   password: "  password " },
    { description: "symbols and numbers", password: "@password123!" },
    { description: "mixed case",          password: "PassWOrD" },
])("a password with $description is accepted and unchanged", ({ password }) =>
{
    const result = NewPassword.parse(password)

    expect(result).toEqual({ kind: "valid", value: password })
})
