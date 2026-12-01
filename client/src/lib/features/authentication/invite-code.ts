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
    ALLOWED: /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]+$/,
    LENGTH:  8,

    /**
     *  Parse the raw code against its constraints and returns the cleaned code, or the error reason.
     */
    parse(raw: string): InviteCode
    {
        const cleaned = raw
            .trim()
            .replaceAll('-', '')
            .toUpperCase()

        if (!InviteCode.ALLOWED.test(cleaned))  return { kind: "invalid", reason: "invalid-character" }
        if (cleaned.length < InviteCode.LENGTH) return { kind: "invalid", reason: "too-short" }
        if (cleaned.length > InviteCode.LENGTH) return { kind: "invalid", reason: "too-long" }

        return { kind: "valid", value: cleaned }
    }
}
