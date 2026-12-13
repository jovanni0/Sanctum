


const UNITS = [
    { unit: "year",   seconds: 31_536_000 },
    { unit: "month",  seconds:  2_592_000 },
    { unit: "day",    seconds:     86_400 },
    { unit: "hour",   seconds:      3_600 },
    { unit: "minute", seconds:         60 },
] as const

const RELATIVE = new Intl.RelativeTimeFormat("en", { numeric: "always" })



export const Dates =
{
    /**
     *  Converts a date to `DD Mon YYYY` format.
     */
    toDmyFormat(raw: string): string
    {
        const date = new Date(raw)

        return date.toLocaleDateString("en-GB", {
            day:   "2-digit",
            month: "short",
            year:  "numeric",
        })
    },


    /**
     *  Splits a duration into a value and a unit. A unit is only used once there are at least two of it,
     *  so 47 hours stays "47 hours" instead of rounding down to "1 day". Always rounds down, so a countdown
     *  never promises more time than is left.
     */
    duration(ms: number): { value: number, unit: Intl.RelativeTimeFormatUnit }
    {
        const seconds = Math.floor(Math.abs(ms) / 1000)
        const match   = UNITS.find(it => seconds >= 2 * it.seconds)

        return match !== undefined
            ? { value: Math.floor(seconds / match.seconds), unit: match.unit }
            : { value: seconds,                            unit: "second" }
    },


    /**
     *  How long ago a past date was: "3 hours ago". A future date reads "in 3 hours".
     */
    timeAgo(raw: string, now = new Date()): string
    {
        return Dates.relative(new Date(raw).getTime() - now.getTime())
    },


    /**
     *  How long until a future date: "in 47 hours". A past date reads "3 hours ago".
     */
    timeUntil(raw: string, now = new Date()): string
    {
        return Dates.relative(new Date(raw).getTime() - now.getTime())
    },


    /**
     *  A signed duration in words: negative is the past ("2 days ago"), positive the future ("in 2 days").
     */
    relative(ms: number): string
    {
        const { value, unit } = Dates.duration(ms)

        return RELATIVE.format(ms < 0 ? -value : value, unit)
    },
}
