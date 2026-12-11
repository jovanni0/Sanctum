import type { PageLoad }                from "./$types"
import      { dev }                     from "$app/env"
import      { AccountApi }              from "#lib/features/account/account-api.ts"
import      { server_client }           from "#lib/composition-root.ts"
import      { session_manager }         from "#lib/composition-root.ts"
import      { snackbar_queue }          from "#lib/composition-root.ts"
import      { NewPasswordManager }      from "#lib/features/account/new-password-manager.svelte.ts"
import      { MemorySessionStorage }    from "#lib/core/session/memory-session-storage.ts"
import      { PersistedSessionManager } from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { Session }                 from "#lib/core/session/session.ts"
import      { FakeNewPasswordClient }   from "#lib/dev/fake-new-password-client.ts"
import      { FAKE_RESET_ACCOUNT }      from "#lib/dev/fake-new-password-client.ts"
import      { NEW_PASSWORD_SCENARIOS }  from "#lib/dev/fake-new-password-client.ts"



const FAKE_SERVER: Session.ServerInfo = {
    base_url: "http://fake.local:7490",
    name:     "Fake server",
}



export const load: PageLoad = async ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = NEW_PASSWORD_SCENARIOS.find(it => it.slug === slug)

        if (scenario === undefined)
        {
            throw new Error(`Unknown new password scenario: ${slug}`)
        }

        const storage     = new MemorySessionStorage(Session.authenticated(FAKE_SERVER, "fake-token", FAKE_RESET_ACCOUNT))
        const session     = await PersistedSessionManager.create(storage)
        const account_api = new AccountApi(new FakeNewPasswordClient(scenario))

        return {
            session_manager:      session,
            snackbar_queue:       snackbar_queue,
            new_password_manager: new NewPasswordManager(account_api, () => scenario.online ?? true),
            is_gallery:           true,
        }
    }

    const account_api = new AccountApi(server_client)

    return {
        session_manager:      session_manager,
        snackbar_queue:       snackbar_queue,
        new_password_manager: new NewPasswordManager(account_api, () => navigator.onLine),
        is_gallery:           false,
    }
}
