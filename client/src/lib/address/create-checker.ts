import { ServerChecker } from "#lib/address/server-checker.svelte.ts";
import { FakePingClient , PING_SCENARIOS} from "#lib/address/fake-ping-client.ts";
import { dev } from "$app/env";
import { OpenHttpClient } from "#lib/http/open-http-client.ts";



export function createChecker(url: URL): ServerChecker
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = PING_SCENARIOS.find(it => it.slug === slug)

        if (!scenario)
            throw new Error(`Unknown ping scenario: ${slug}`)

        return new ServerChecker(new FakePingClient(scenario), () => scenario.online ?? true)
    }

    return new ServerChecker(new OpenHttpClient(), () => navigator.onLine)
}
