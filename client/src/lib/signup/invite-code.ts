


export type InvalidInviteReason =
    | "too-long"
    | "too-short"
    | "invalid-character"

export interface InvalidInviteCode
{
    kind:   "invalid"
    reason: InvalidInviteReason
}


export interface ValidInviteCode
{
    kind:  "valid"
    value: string
}


export type InviteCode = InvalidInviteCode | ValidInviteCode

const ALLOWED = /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]+$/
const LENGTH = 8


export const InviteCode = {
    /**
     *  Checks the raw code against its constraints and returns the cleaned code, or the error reason.
     */
    check(raw: string): InviteCode
    {
        const cleaned = raw
            .trim()
            .replaceAll('-', '')
            .toUpperCase()

        if (cleaned.length < LENGTH) return { kind: "invalid", reason: "too-short" }
        if (cleaned.length > LENGTH) return { kind: "invalid", reason: "too-long" }
        if (!ALLOWED.test(cleaned))  return { kind: "invalid", reason: "invalid-character" }

        return { kind: "valid", value: cleaned }
    }
}
