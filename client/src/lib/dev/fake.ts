import type { Guard }                   from "#lib/core/guards.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"



export const Fake =
{
    /**
     *  Waits the specified number of milliseconds before continuing execution.
     */
    wait(ms: number): Promise<void>
    {
        return new Promise(resolve => setTimeout(resolve, ms))
    },


    /**
     *  Checks that the provided object has a record structure.
     */
    isRecord(value: unknown): value is Record<string, unknown>
    {
        return typeof value === "object" && value !== null && !Array.isArray(value)
    },


    /**
     *  Checks the provided value implements the expected type.
     */
    checkGuard<type_T>(path: string, guard: Guard<type_T>, value: unknown): type_T
    {
        if (!guard(value))
        {
            throw new UnexpectedResponseError(`The response from ${path} doesn't have the expected shape`)
        }

        return value as type_T
    }
}
