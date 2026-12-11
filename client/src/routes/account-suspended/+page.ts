import type { PageLoad }        from "./$types"
import      { account_api }     from "#lib/composition-root.ts"
import      { session_manager } from "#lib/composition-root.ts"
import      { snackbar_queue }  from "#lib/composition-root.ts"



export const load: PageLoad = () =>
{
    return {
        session_manager,
        account_api,
        snackbar_queue,
    }
}
