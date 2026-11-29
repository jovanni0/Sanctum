import {PreferencesSessionStorage} from "#lib/session/preferences-session-storage.ts";
import {PersistedSessionManager} from "#lib/session/persisted-session-manager.svelte.ts";
import type {SessionManager} from "#lib/session/session-manager.ts";



const session_storage = new PreferencesSessionStorage()

export const session_manager: SessionManager = await PersistedSessionManager.create(session_storage)
