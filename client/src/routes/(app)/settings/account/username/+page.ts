import type { PageLoad }                from "./$types"
import      { dev }                     from "$app/env"
import      { navigation }              from "#lib/composition-root.ts"
import      { session_manager }         from "#lib/composition-root.ts"
import      { snackbar_queue }          from "#lib/composition-root.ts"
import      { UsernameManager }         from "#lib/features/account/username-manager.svelte.ts"
import      { SessionServerClient }     from "#lib/core/http/session-server-client.ts"
import      { OpenHttpClient }          from "#lib/core/http/open-http-client.ts"
import      { AccountApi }              from "#lib/features/account/account-api.ts"
import      { MemorySessionStorage }    from "#lib/core/session/memory-session-storage.ts"
import      { PersistedSessionManager } from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { Session }                 from "#lib/core/session/session.ts"
import      { FAKE_ACCOUNT }            from "#lib/dev/fake-account-client.ts"
import      { FakeUsernameClient }      from "#lib/dev/fake-username-client.ts"
import      { USERNAME_SCENARIOS }      from "#lib/dev/fake-username-client.ts"



const FAKE_SERVER: Session.ServerInfo = {
    base_url: "http://fake.local:7490",
    name:     "Fake server",
}



export const load: PageLoad = async ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = USERNAME_SCENARIOS.find(it => it.slug === slug)

        if (scenario === undefined)
        {
            throw new Error(`Unknown username scenario: ${slug}`)
        }

        const storage     = new MemorySessionStorage(Session.authenticated(FAKE_SERVER, "fake-token", FAKE_ACCOUNT))
        const session     = await PersistedSessionManager.create(storage)
        const account_api = new AccountApi(new FakeUsernameClient(scenario))

        return {
            session_manager:  session,
            snackbar_queue:   snackbar_queue,
            username_manager: new UsernameManager(account_api, () => scenario.online ?? true),
            navigation:       navigation,
            is_gallery:       true,
        }
    }

    const http_client   = new OpenHttpClient()
    const server_client = new SessionServerClient(http_client, session_manager)
    const account_api   = new AccountApi(server_client)

    return {
        session_manager:  session_manager,
        snackbar_queue:   snackbar_queue,
        username_manager: new UsernameManager(account_api, () => navigator.onLine),
        navigation:       navigation,
        is_gallery:       false,
    }
}
