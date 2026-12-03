export declare namespace Discovery
{
    type Status =
        | "idle"
        | "scanning"
        | "finished"
        | "no-wifi"
        | "permission-denied"
        | "error"

    interface Server
    {
        id:      string
        name:    string
        address: string
    }
}



export interface Discovery
{
    readonly servers: readonly Discovery.Server[]
    readonly status:  Discovery.Status

    start(): Promise<void>
    stop():  Promise<void>
}
