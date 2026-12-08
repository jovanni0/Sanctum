import type { PageLoad }            from "./$types"
import      { server_client }       from "#lib/composition-root.ts"
import      { session_manager }     from "#lib/composition-root.ts"
import      { snackbar_queue }      from "#lib/composition-root.ts"
import      { AccountApi }          from "#lib/features/account/account-api.ts"



export const load: PageLoad = () =>
{
    return {
        session:       session_manager,
        account_api:   new AccountApi(server_client),
        snackbar_queue
    }
}
