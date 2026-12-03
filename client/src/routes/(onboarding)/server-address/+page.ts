import type { PageLoad }       from "./$types"
import      { Capacitor }      from "@capacitor/core"
import      { dev }            from "$app/env"
import      { FakePingClient } from "#lib/dev/fake-ping-client.ts"
import      { PING_SCENARIOS } from "#lib/dev/fake-ping-client.ts"
import      { OpenHttpClient } from "#lib/core/http/open-http-client.ts"
import      { StatusApi }      from "#lib/features/server-address/status-api.ts"
import      { ServerAddress }  from "#lib/features/server-address/server-address.svelte.ts"



export const load: PageLoad = ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = PING_SCENARIOS.find(it => it.slug === slug)

        if (scenario === undefined)
        {
            throw new Error(`Unknown server address scenario: ${slug}`)
        }

        const isOnline    = (): boolean => scenario.online ?? true
        const ping_client = new FakePingClient(scenario)
        const status_api  = new StatusApi(ping_client)

        return {
            has_discovery: () => true,
            checker:       new ServerAddress(status_api, isOnline),
            is_gallery:    true
        }
    }
    else
    {
        const isOnline    = (): boolean => navigator.onLine
        const http_client = new OpenHttpClient()
        const status_api  = new StatusApi(http_client)

        return {
            has_discovery: Capacitor.isPluginAvailable("ServerDiscovery"),
            checker:       new ServerAddress(status_api, isOnline),
            is_gallery:    false
        }
    }
}
