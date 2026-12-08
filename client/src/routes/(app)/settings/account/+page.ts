import type { PageLoad }            from "./$types"
import      { session_manager }     from "#lib/composition-root.ts"
import      { snackbar_queue }      from "#lib/composition-root.ts"
import      { AccountApi }          from "#lib/features/account/account-api.ts"
import      { OpenHttpClient }      from "#lib/core/http/open-http-client.ts"
import      { SessionServerClient } from "#lib/core/http/session-server-client.ts"



export const load: PageLoad = () =>
{
    const http_client   = new OpenHttpClient()
    const server_client = new SessionServerClient(http_client, session_manager)

    return {
        session:       session_manager,
        account_api:   new AccountApi(server_client),
        snackbar_queue
    }
}
