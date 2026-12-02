import type { LayoutLoad }      from "./$types"
import      { session_manager } from "#lib/composition-root.ts"
import      { redirect }        from "@sveltejs/kit"
import      { guardRedirect }   from "#lib/core/session/session-guard.ts"



export const ssr = false



/**
 *  Redirect before the page load, to avoid page flash.
 */
export const load: LayoutLoad = ({ route }) =>
{
    const target = guardRedirect(route.id, session_manager.current.kind, "navigation")

    if (target !== null)
    {
        redirect(307, target)
    }
}
