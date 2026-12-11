import type { LayoutLoad }      from "./$types"
import      { session_manager } from "#lib/composition-root.ts"
import      { navigation }      from "#lib/composition-root.ts"
import      { guardRedirect }   from "#lib/core/session/session-guard.ts"
import      { SessionGuard }    from "#lib/core/session/session-guard.ts"
import      { Dev }             from "#lib/dev/dev.ts"



export const ssr = false



/**
 *  Redirect before the page load, to avoid page flash.
 */
export const load: LayoutLoad = ({ route, url }) =>
{
    // gallery scenarios run on a fake session: the real one must not redirect them
    if (Dev.isScenario(url))
    {
        return
    }

    const target = guardRedirect(route.id, SessionGuard.access(session_manager), "navigation")

    if (target !== null)
    {
        void navigation.resetTo(target)
    }
}
