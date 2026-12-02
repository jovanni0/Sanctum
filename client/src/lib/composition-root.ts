import type { SessionManager }            from "#lib/core/session/session-manager.ts"
import      { PreferencesSessionStorage } from "#lib/core/session/preferences-session-storage.ts"
import      { PersistedSessionManager }   from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { Preferences }               from "@capacitor/preferences"



const session_storage = new PreferencesSessionStorage(Preferences)

export const session_manager: SessionManager = await PersistedSessionManager.create(session_storage)
