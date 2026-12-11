import type { SessionManager }            from "#lib/core/session/session-manager.ts"
import      { PreferencesSessionStorage } from "#lib/core/session/preferences-session-storage.ts"
import      { PersistedSessionManager }   from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { Preferences }               from "@capacitor/preferences"
import      { goto }                      from "$app/navigation"
import      { page }                      from "$app/state"
import      { Navigation }                from "#lib/core/navigation.ts"
import      { App as CapacitorApp }       from "@capacitor/app"
import      { SnackbarQueue }             from "#lib/core/snackbar-queue.svelte.ts"
import      { AccountSync }               from "#lib/features/account/account-sync.ts"
import      { AccountApi }                from "#lib/features/account/account-api.ts"
import      { SessionServerClient }       from "#lib/core/http/session-server-client.ts"
import      { OpenHttpClient }            from "#lib/core/http/open-http-client.ts"



const session_storage = new PreferencesSessionStorage(Preferences)

export const session_manager: SessionManager = await PersistedSessionManager.create(session_storage)
export const navigation = new Navigation({
    exitApp:    () => CapacitorApp.exitApp(),
    navigateTo: goto,
    page:       page,
    history:    { back: () => { history.back() } },
})
export const snackbar_queue = new SnackbarQueue()


let account_sync: AccountSync | null = null
const http_client   = new OpenHttpClient()
const server_client = new SessionServerClient(
    http_client,
    session_manager,
    () => { void account_sync?.refresh() },
    () =>
    {
        const current = session_manager.current

        if (current.kind === "authenticated" && current.user.status !== "SUSPENDED")
        {
            void session_manager.updateUser({ ...current.user, status: "SUSPENDED" })
        }
    },
    () =>
    {
        const current = session_manager.current

        if (current.kind === "authenticated" && !current.user.must_change_password)
        {
            void session_manager.updateUser({ ...current.user, must_change_password: true })
        }
    })
const account_api   = new AccountApi(server_client)
account_sync = new AccountSync(session_manager, account_api)

export {
    account_sync,
    server_client,
    account_api,
}
