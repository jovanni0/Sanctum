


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
    }
}
