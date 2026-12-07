import type { SessionManager }            from "#lib/core/session/session-manager.ts"
import      { PreferencesSessionStorage } from "#lib/core/session/preferences-session-storage.ts"
import      { PersistedSessionManager }   from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { Preferences }               from "@capacitor/preferences"
import      { goto }                      from "$app/navigation"
import      { page }                      from "$app/state"
import      { Navigation }                from "#lib/core/navigation.ts"
import      { App as CapacitorApp }       from "@capacitor/app"
import      { SnackbarQueue }             from "#lib/core/snackbar-queue.svelte.ts"



const session_storage = new PreferencesSessionStorage(Preferences)

export const session_manager: SessionManager = await PersistedSessionManager.create(session_storage)
export const navigation = new Navigation({
    exitApp:    () => CapacitorApp.exitApp(),
    navigateTo: goto,
    page:       page,
    history:    { back: () => { history.back() } },
})
export const snackbar_queue = new SnackbarQueue()
