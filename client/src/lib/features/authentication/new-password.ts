/**
 *  The states `NewPassword` can be in.
 */
export declare namespace NewPassword
{
    type ErrorReason = "too-long" | "too-short"

    export interface Invalid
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
 *  The `NewPassword` type.
 */
export type NewPassword = NewPassword.Valid | NewPassword.Invalid


/**
 *  `NewPassword` constats and logic.
 */
export const NewPassword =
{
    min_length: 8,
    max_length: 128,

    /**
     *  Parses the provided string and returns a `NewPassword` object.
     */
    parse(raw: string): NewPassword
    {
        if (raw.length < NewPassword.min_length) return { kind: "invalid", reason: "too-short" }
        if (raw.length > NewPassword.max_length) return { kind: "invalid", reason: "too-long" }

        return { kind: "valid", value: raw }
    }
}


