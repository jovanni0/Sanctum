import      { NetworkError }             from "#lib/core/http/api-error.ts"
import      { TimeoutError }             from "#lib/core/http/api-error.ts"



export class Api
{
    /**
     *  The failures every request shares: the server couldn't be reached, didn't answer, or something unexpected.
     */
    public static transportOutcome(error: unknown, context: string): { kind: "unreachable" } | { kind: "timeout" } | { kind: "error" }
    {
        if (error instanceof NetworkError) return { kind: "unreachable" }
        if (error instanceof TimeoutError) return { kind: "timeout" }

        console.error(context, error)
        return { kind: "error" }
    }
}
