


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
     *  Measures the time interval between two dates and returns the duration
     *  using the largest unit smaller than the interval itself.
     */
    timeDifference(diff: number): string
    {
        const seconds = Math.floor(Math.abs(diff) / 1000)

        const intervals = [
            { limit: 60,       divisor: 1,        unit: "second" },
            { limit: 3600,     divisor: 60,       unit: "minute" },
            { limit: 86400,    divisor: 3600,     unit: "hour"   },
            { limit: 2592000,  divisor: 86400,    unit: "day"    },
            { limit: 31536000, divisor: 2592000,  unit: "month"  },
            { limit: Infinity, divisor: 31536000, unit: "year"   }
        ]

        const interval = intervals.find(interval => seconds < interval.limit)

        if (interval === undefined)
        {
            return "right now"
        }

        const value = Math.floor(seconds / interval.divisor)

        return `${value} ${interval.unit}${value !== 1 ? "s" : ""}`
    },


    /**
     *  Measures the time interval from a past date to the present.
     */
    timeAgo(raw: string, now = new Date()): string
    {
        const date = new Date(raw)
        const diff = now.getTime() - date.getTime()

        return diff < 0
            ? `in ${this.timeDifference(diff)}`
            : `${this.timeDifference(diff)} ago`
    },


    /**
     *  Measures the time interval from the present to a future date.
     */
    timeUntil(raw: string, now = new Date()): string
    {
        const date = new Date(raw)
        const diff = date.getTime() - now.getTime()

        return diff < 0
            ? `${this.timeDifference(diff)} ago`
            : `in ${this.timeDifference(diff)}`
    }
}
