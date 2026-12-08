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
    min_length: 3,
    max_length: 32,


    /**
     *  Parses the provided string and returns a `Username` object: 3-32 lowercase letters, digits or `_`.
     *  Does not change the case: the signup field lowercases as the user types.
     */
    parse(raw: string): Username
    {
        if (!/^[a-z0-9_]*$/.test(raw))        return { kind: "invalid", reason: "illegal-character" }
        if (raw.length < Username.min_length) return { kind: "invalid", reason: "too-short" }
        if (raw.length > Username.max_length) return { kind: "invalid", reason: "too-long" }

        return { kind: "valid", value: raw }
    },


    /**
     *  Counts user-perceived characters, so an emoji made of several code points counts as one.
     */
    length(value: string): number
    {
        return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)].length
    },
}
