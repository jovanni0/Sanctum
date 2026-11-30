import type { PageLoad }  from "./$types"
import      { Capacitor } from "@capacitor/core";
import {createChecker} from "#lib/address/create-checker.ts";



export const load: PageLoad = ({ url }) =>
{
    const checker = createChecker(url)

    return {
        is_discovery_available: Capacitor.isPluginAvailable("ServerDiscovery"),
        checker
    }
}
