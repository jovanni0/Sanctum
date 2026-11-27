/**
 *  Describes a discovered server.
 */
export interface DiscoveredServer
{
    id:      string
    name:    string
    address: string
}


/**
 *  The states the discovery service can be in.
 */
export type DiscoveryStatus =
    | "idle"
    | "scanning"
    | "finished"
    | "no-wifi"
    | "permission-denied"
    | "error"


export interface ServerDiscovery
{
    readonly servers: readonly DiscoveredServer[]
    readonly status:  DiscoveryStatus

    start(): void
    stop():  void
}
