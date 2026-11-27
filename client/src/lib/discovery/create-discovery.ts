import type { ServerDiscovery }       from "#lib/discovery/server-discovery.ts";
import      { Optional }              from "#lib/optional.ts";
import      { FakeDiscovery,
              SCENARIOS }             from "#lib/discovery/fake-discovery.svelte.ts";
import      { dev }                   from "$app/env";
import      { Capacitor }             from "@capacitor/core";
import      { NetworkDiscovery }      from "#lib/discovery/network-discovery.svelte.ts";
import      { ServerDiscoveryNative } from "#lib/discovery/native-discovery-plugin.ts";



const DISCOVERY_CONFIG = {
    broadcast_interval_ms: 2000,
    broadcast_count: 5
}



export function createDiscovery(url: URL): Optional<ServerDiscovery>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = SCENARIOS.find(it => it.slug === slug)

        if (!scenario)
        {
            throw Error(`Unknown discovery scenario: ${slug}`)
        }

        const discovery = new FakeDiscovery()
        discovery.play(scenario)

        return Optional.from(discovery)
    }

    if (Capacitor.isPluginAvailable("ServerDiscovery"))
    {
        return Optional.from(new NetworkDiscovery(ServerDiscoveryNative, DISCOVERY_CONFIG))
    }

    return Optional.none()
}
