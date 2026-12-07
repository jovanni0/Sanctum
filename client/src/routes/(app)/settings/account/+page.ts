import type { PageLoad } from "./$types"
import {session_manager} from "#lib/composition-root.ts";



export const load: PageLoad = () =>
{
    return {
        session: session_manager
    }
}
