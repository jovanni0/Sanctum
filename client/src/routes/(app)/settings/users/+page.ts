import type { PageLoad } from "./$types"
import {UserManager} from "#lib/features/user/user-manager.svelte.ts";
import {UserApi} from "#lib/features/user/user-api.ts";
import { server_client }   from "#lib/composition-root.ts"
import { navigation }      from "#lib/composition-root.ts"
import { session_manager } from "#lib/composition-root.ts"



export const load: PageLoad = () =>
{
    const user_api     = new UserApi(server_client)
    const user_manager = new UserManager(user_api, () => navigator.onLine)

    void user_manager.refresh()

    return {
        user_manager,
        navigation,
        session_manager,
    }
}
