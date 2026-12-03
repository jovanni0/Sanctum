import type { PageLoad }                from "./$types"
import      { redirect }                from "@sveltejs/kit"
import      { dev }                     from "$app/env"
import      { FakeDiscovery }           from "#lib/dev/fake-discovery.svelte.ts"
import      { SCENARIOS }               from "#lib/dev/fake-discovery.svelte.ts"
import      { Capacitor }               from "@capacitor/core"
import      { NetworkDiscovery }        from "#lib/features/discovery/network-discovery.svelte.ts"
import      { NativeServerDiscovery }   from "#lib/features/discovery/native-discovery-plugin.ts"
import      { MemorySessionStorage }    from "#lib/core/session/memory-session-storage.ts"
import      { PersistedSessionManager } from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { session_manager }         from "#lib/composition-root.ts"



const DISCOVERY_CONFIG = {
    broadcast_interval_ms: 2000,
    broadcast_count: 5
}



export const load: PageLoad = async ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = SCENARIOS.find(it => it.slug === slug)

        if (scenario === undefined)
        {
            throw Error(`Unknown discovery scenario: ${slug}`)
        }

        const storage         = new MemorySessionStorage()
        const session_manager = await PersistedSessionManager.create(storage)
        const discovery       = new FakeDiscovery()
        discovery.scenario = scenario

        void discovery.start()

        return { discovery, session_manager }
    }
    else
    {
        if (!Capacitor.isPluginAvailable("ServerDiscovery"))
        {
            redirect(307, "/server-address")
        }

        const discovery = new NetworkDiscovery(NativeServerDiscovery, DISCOVERY_CONFIG)
        await discovery.start()

        return { discovery, session_manager }
    }
}
