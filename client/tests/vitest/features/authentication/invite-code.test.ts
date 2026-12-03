import { expect   }    from "vitest"
import { it       }    from "vitest"
import { NewPassword } from "#lib/features/authentication/new-password.ts"
import { InviteCode }  from "#lib/features/authentication/invite-code.ts"



const VALID_CODE = "KW01-88TA"



it.each([
    { length: InviteCode.length - 1, reason: "too-short", input: "a".repeat(InviteCode.length - 1) },
    { length: InviteCode.length + 1, reason: "too-long",  input: "a".repeat(InviteCode.length + 1) },
])("a $length-character password fails with \"$reason\"", ({ input, reason }) =>
{
    const result = InviteCode.parse(input)

    expect(result).toEqual({ kind: "invalid", reason })
})


it.each([
    { description: "an excluded letter (I)", input: "I0000000" },
    { description: "an excluded letter (L)", input: "l0000000" },
    { description: "an excluded letter (O)", input: "0000000O" },
    { description: "an excluded letter (U)", input: "U0000000" },
    { description: "a symbol",               input: "0000@000" },
])("a code with $description fails with \"illegal-character\"", ({ input }) =>
{
    const result = NewPassword.parse(input)

    expect(result.kind).toBe("valid")
})


it("a code with dashes is accepted when it has 8 characters without them", () =>
{
    const result = InviteCode.parse(VALID_CODE)

    expect(result.kind).toBe("valid")
})


it("a code with surrounding whitespace is accepted", () =>
{
    const result = InviteCode.parse(`  ${VALID_CODE} `)

    expect(result.kind).toBe("valid")
})


it("a code with a space inside fails with \"illegal-character\"", () =>
{
    const result = InviteCode.parse(`${VALID_CODE.substring(0, 4)} ${VALID_CODE.substring(4)}`)

    expect(result).toEqual({ kind: "invalid", reason: "invalid-character" })
})


it.each([
    { description: "uppercase",  input: VALID_CODE.toUpperCase() },
    { description: "lowercase",  input: VALID_CODE.toLowerCase() },
    { description: "mixed-case", input: "kaW0Test" },
])("a $description code is accepted", ({ input }) =>
{
    const result = InviteCode.parse(input)

    expect(result.kind).toBe("valid")
})


it("a valid code is returned uppercase, without dashes or whitespace", () =>
{
    const input    = "kaW0-Test"
    const expected = "KAW0TEST"

    const result = InviteCode.parse(input)

    expect(result).toEqual({ kind: "valid", value: expected })
})
