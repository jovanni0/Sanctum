import type {ServerDiscovery} from "#lib/discovery/server-discovery.ts";
import {FakeDiscovery, SCENARIOS} from "#lib/discovery/fake-discovery.svelte.ts";



export function createDiscovery(): ServerDiscovery
{
    const slug       = new URLSearchParams(location.search).get("scenario")
    const scenario = SCENARIOS.find(it => it.slug === slug) ?? SCENARIOS[0]!

    const discovery = new FakeDiscovery()
    discovery.play(scenario)

    return discovery
}
