// routes/login/+page.ts
import type { PageLoad }                from "./$types"
import type { ServerInfo }              from "#lib/session/session.ts"
import      { dev }                     from "$app/env"
import      { redirect }                from "@sveltejs/kit"
import      { AuthApi }                 from "#lib/auth/auth-api.ts"
import      { session_manager }         from "#lib/composition-root.ts"
import      { OpenHttpClient }          from "#lib/http/open-http-client.ts"
import      { CredentialsChecker }      from "#lib/login/credentials-checker.svelte.ts"
import      { AUTH_SCENARIOS,
    FakeAuthClient }          from "#lib/login/fake-login-client.ts"
import      { MemorySessionStorage }    from "#lib/session/memory-session-storage.ts"
import      { PersistedSessionManager } from "#lib/session/persisted-session-manager.svelte.ts"
import      { Session }                 from "#lib/session/session.ts"
import type { SessionManager }          from "#lib/session/session-manager.ts"



const FAKE_SERVER: ServerInfo = {
    base_url: "http://fake.local:7490",
    name:     "Fake server",
}



export const load: PageLoad = async ({ url }) =>
{
    const slug = url.searchParams.get("scenario")

    if (dev && slug !== null)
    {
        const scenario = AUTH_SCENARIOS.find(it => it.slug === slug)

        if (!scenario)
        {
            throw new Error(`Unknown auth scenario: ${slug}`)
        }

        const session: SessionManager = await PersistedSessionManager.create(
            new MemorySessionStorage(Session.connected(FAKE_SERVER))
        )

        return {
            checker: new CredentialsChecker(new AuthApi(new FakeAuthClient(scenario), FAKE_SERVER.base_url), () => scenario.online ?? true),
            session: session,
            server:  FAKE_SERVER,
        }
    }

    const server = session_manager.server

    if (server === null)
    {
        redirect(307, "/server-address")
    }

    return {
        checker: new CredentialsChecker(new AuthApi(new OpenHttpClient(), server.base_url), () => navigator.onLine),
        session: session_manager as SessionManager,
        server:  server,
    }
}
