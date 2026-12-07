


/**
 *  Avatar colours, picked by hashing the name. Each one maps to an `avatar.<tone>.bg` / `.text` token pair.
 */
const TONES = ["clay", "ochre", "olive", "teal", "slate", "plum"] as const
export type AvatarTone = typeof TONES[number]



export const Avatar = {
    /**
     *  Up to two initials: the first letters of the first two words ("Big Bad John" → "BB", "jane" → "J").
     */
    initials(name: string): string
    {
        const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => segmenter.segment(word)[Symbol.iterator]().next().value?.segment ?? "")
            .join("")
            .toLocaleUpperCase()
    },


    /**
     *  A stable color for the name, so the same person has the same color everywhere.
     */
    tone(name: string): AvatarTone
    {
        let hash = 0

        for (const char of name)
        {
            hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
        }

        return TONES[hash % TONES.length] ?? "clay"
    },
}
