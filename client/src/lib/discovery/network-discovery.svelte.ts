import type {DiscoveredServer, DiscoveryStatus, ServerDiscovery} from "#lib/discovery/server-discovery.ts";




export class NetworkDiscovery implements ServerDiscovery
{
    readonly servers: DiscoveredServer[] = $state([])
    readonly status:  DiscoveryStatus    = $state("idle")



    public start(): void
    {

    }


    public stop(): void
    {

    }
}
