import type { PageLoad }                from "./$types"
import type { ServerInfo }              from "#lib/session/session.ts"
import      { dev }                     from "$app/env"
import      { redirect }                from "@sveltejs/kit"
import      { AuthenticationApi }       from "#lib/features/authentication/authentication-api.ts"
import      { session_manager }         from "#lib/composition-root.ts"
import      { OpenHttpClient }          from "#lib/core/http/open-http-client.ts"
import      { MemorySessionStorage }    from "#lib/session/memory-session-storage.ts"
import      { PersistedSessionManager } from "#lib/session/persisted-session-manager.svelte.ts"
import      { Session }                 from "#lib/session/session.ts"
import      { FakeLoginClient }         from "#lib/dev/fake-login-client.ts"
import      { LOGIN_SCENARIOS }         from "#lib/dev/fake-login-client.ts"
import      { LoginManager}             from "#lib/features/authentication/login-manager.svelte.ts"



const FAKE_SERVER: ServerInfo = {
    base_url: "http://fake.local:7490",
    name:     "Fake server",
}



export const load: PageLoad = async ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = LOGIN_SCENARIOS.find(it => it.slug === slug)

        if (!scenario)
        {
            throw new Error(`Unknown auth scenario: ${slug}`)
        }

        const storage     = new MemorySessionStorage(Session.connected(FAKE_SERVER))
        const session     = await PersistedSessionManager.create(storage)
        const http_client = new FakeLoginClient(scenario)
        const auth_api    = new AuthenticationApi(http_client, FAKE_SERVER.base_url)

        return {
            manager:    new LoginManager(auth_api, () => scenario.online ?? true),
            session:    session,
            server:     FAKE_SERVER,
            is_gallery: true
        }
    }
    else
    {
        const server = session_manager.server

        if (server === null)
        {
            redirect(307, "/server-address")
        }

        const http_client = new OpenHttpClient()
        const auth_api    = new AuthenticationApi(http_client, server.base_url)

        return {
            manager:    new LoginManager(auth_api, () => navigator.onLine),
            session:    session_manager,
            server:     server,
            is_gallery: false
        }
    }

}
