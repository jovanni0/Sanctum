import type { PageLoad }                from "./$types"
import      { dev }                     from "$app/env"
import      { navigation }              from "#lib/composition-root.ts"
import      { snackbar_queue }          from "#lib/composition-root.ts"
import      { session_manager }         from "#lib/composition-root.ts"
import      { AccountApi }              from "#lib/features/account/account-api.ts"
import      { SessionServerClient }     from "#lib/core/http/session-server-client.ts"
import      { OpenHttpClient }          from "#lib/core/http/open-http-client.ts"
import      { DisplayNameManager }      from "#lib/features/account/display-name-manager.svelte.ts"
import      { MemorySessionStorage }    from "#lib/core/session/memory-session-storage.ts"
import      { PersistedSessionManager } from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { Session }                 from "#lib/core/session/session.ts"
import      { FakeAccountClient }       from "#lib/dev/fake-account-client.ts"
import      { FAKE_ACCOUNT }            from "#lib/dev/fake-account-client.ts"
import      { DISPLAY_NAME_SCENARIOS }  from "#lib/dev/fake-account-client.ts"
import      { SnackbarQueue }           from "#lib/core/snackbar-queue.svelte.ts"



const FAKE_SERVER: Session.ServerInfo = {
    base_url: "http://fake.local:7490",
    name:     "Fake server",
}



export const load: PageLoad = async ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = DISPLAY_NAME_SCENARIOS.find(it => it.slug === slug)

        if (scenario === undefined)
        {
            throw new Error(`Unknown display name scenario: ${slug}`)
        }

        const storage     = new MemorySessionStorage(Session.authenticated(FAKE_SERVER, "fake-token", FAKE_ACCOUNT))
        const session     = await PersistedSessionManager.create(storage)
        const account_api = new AccountApi(new FakeAccountClient(scenario))

        return {
            session:        session,
            navigation:     navigation,
            snackbar_queue: snackbar_queue,
            manager:        new DisplayNameManager(account_api, () => scenario.online ?? true),
            is_gallery:     true,
        }
    }

    const http_client   = new OpenHttpClient()
    const server_client = new SessionServerClient(http_client, session_manager)
    const account_api   = new AccountApi(server_client)

    return {
        session:        session_manager,
        navigation:     navigation,
        snackbar_queue: snackbar_queue,
        manager:        new DisplayNameManager(account_api, () => navigator.onLine),
        is_gallery:     false,
    }
}
