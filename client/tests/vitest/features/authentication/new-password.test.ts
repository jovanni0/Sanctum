import { expect   }    from "vitest"
import { it       }    from "vitest"
import { NewPassword } from "#lib/features/authentication/new-password.ts"



it.each([
    { length: NewPassword.MIN_LENGTH - 1, reason: "too-short", input: "a".repeat(NewPassword.MIN_LENGTH - 1) },
    { length: NewPassword.MAX_LENGTH + 1, reason: "too-long",  input: "a".repeat(NewPassword.MAX_LENGTH + 1) },
])(`a $length-character password fails with "$reason"`, ({ input, reason }) =>
{
    const result = NewPassword.parse(input)

    expect(result).toEqual({ kind: "invalid", reason })
})


it.each([
    { length: NewPassword.MIN_LENGTH, input: "a".repeat(NewPassword.MIN_LENGTH) },
    { length: NewPassword.MAX_LENGTH, input: "a".repeat(NewPassword.MAX_LENGTH) },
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
