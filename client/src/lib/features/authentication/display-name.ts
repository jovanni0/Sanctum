/**
 *  The states `DisplayName` can be in.
 */
export declare namespace DisplayName
{
    type ErrorReason = "empty" | "illegal-character" | "too-long"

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
 *  The `DisplayName` type.
 */
export type DisplayName = DisplayName.Valid | DisplayName.Invalid



/**
 *  `DisplayName` constants and logic. Mirrors the server's rules, so the server accepts what this accepts.
 */
export const DisplayName =
{
    max_length: 32,

    /**
     *  Normalizes the name the way the server stores it: NFC, trimmed, runs of spaces, tabs and line breaks
     *  collapsed into one space.
     */
    normalize(raw: string): string
    {
        return raw.normalize("NFC").trim().replace(/[ \t\n\v\f\r]+/g, " ")
    },


    /**
     *  Counts user-perceived characters, so an emoji made of several code points counts as one.
     */
    length(value: string): number
    {
        return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)].length
    },


    /**
     *  Parses the provided string and returns a `DisplayName` object with the normalized value.
     */
    parse(raw: string): DisplayName
    {
        const value = DisplayName.normalize(raw)

        if (value === "")                                       return { kind: "invalid", reason: "empty" }
        if (/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value))                return { kind: "invalid", reason: "illegal-character" }
        if (DisplayName.length(value) > DisplayName.max_length) return { kind: "invalid", reason: "too-long" }

        return { kind: "valid", value }
    },
}
