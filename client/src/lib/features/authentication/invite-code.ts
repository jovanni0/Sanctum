/**
 *  The states `InviteCode` can be in.
 */
export declare namespace InviteCode
{
    type ErrorReason = "too-long" | "too-short" | "invalid-character"

    interface Invalid
    {
        kind:   "invalid"
        reason: ErrorReason
    }

    interface Valid
    {
        kind:  "valid"
        value: string
    }
}


/**
 *  The `InviteCode` type.
 */
export type InviteCode = InviteCode.Valid | InviteCode.Invalid


/**
 *  `InviteCode` constats and logic.
 */
export const InviteCode =
{
    allowed_character: /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]+$/,
    length: 8,

    /**
     *  Parse the raw code against its constraints and returns the cleaned code, or the error reason.
     */
    parse(raw: string): InviteCode
    {
        const cleaned = raw
            .trim()
            .replaceAll("-", "")
            .toUpperCase()

        if (!InviteCode.allowed_character.test(cleaned))  return { kind: "invalid", reason: "invalid-character" }
        if (cleaned.length < InviteCode.length) return { kind: "invalid", reason: "too-short" }
        if (cleaned.length > InviteCode.length) return { kind: "invalid", reason: "too-long" }

        return { kind: "valid", value: cleaned }
    }
}
