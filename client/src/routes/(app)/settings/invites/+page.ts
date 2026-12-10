import type { PageLoad }        from "./$types"
import      { InviteManager }   from "#lib/features/invite/invite-manager.svelte.ts"
import      { InviteApi }       from "#lib/features/invite/invite-api.ts"
import      { server_client }   from "#lib/composition-root.ts"
import      { session_manager } from "#lib/composition-root.ts"
import      { snackbar_queue }  from "#lib/composition-root.ts"
import      { navigation }      from "#lib/composition-root.ts"



export const load: PageLoad = () =>
{
    const invite_api     = new InviteApi(server_client)
    const invite_manager = new InviteManager(invite_api, () => navigator.onLine)

    void invite_manager.refresh()

    return {
        invite_manager,
        session_manager,
        snackbar_queue,
        navigation,
    }
}
