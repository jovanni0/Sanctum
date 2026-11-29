import {SessionManager} from "#lib/session/session-manager.svelte.ts";
import {PreferencesSessionStorage} from "#lib/session/preferences-session-storage.ts";



const session_storage = new PreferencesSessionStorage()

export const session_manager = await SessionManager.create(session_storage)
