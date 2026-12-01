/**
 *  The states `Username` can be in.
 */
export declare namespace Username
{
    type ErrorReason = "illegal-character" | "too-long" | "too-short"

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
 *  The `Username` type.
 */
export type Username = Username.Valid | Username.Invalid


/**
 *  `Username` constats and logic.
 */
export const Username =
{
    REGEX:      /^[a-zA-Z0-9_+'.-]*$/,
    MIN_LENGTH: 3,
    MAX_LENGTH: 32,

    /**
     *  Parses the provided string and returns a `Username` object.
     */
    parse(raw: string): Username
    {
        if (!Username.REGEX.test(raw))        return { kind: "invalid", reason: "illegal-character" }
        if (raw.length < Username.MIN_LENGTH) return { kind: "invalid", reason: "too-short" }
        if (raw.length > Username.MAX_LENGTH) return { kind: "invalid", reason: "too-long" }

        return { kind: "valid", value: raw }
    }
}
