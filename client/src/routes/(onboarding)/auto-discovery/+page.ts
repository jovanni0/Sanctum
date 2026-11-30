import type { PageLoad }        from "./$types"
import      { createDiscovery } from "#lib/discovery/create-discovery.ts";
import      { redirect }        from "@sveltejs/kit";



export const load: PageLoad = ({ url }) =>
{
    const discovery = createDiscovery(url)

    if (discovery.isNone())
    {
        redirect(307, "/server-address")
    }

    return { discovery: discovery.value }
}
