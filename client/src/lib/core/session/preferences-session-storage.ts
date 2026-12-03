import type { SessionStorage }   from "#lib/core/session/session-storage.ts"
import type { PreferencesPlugin} from "@capacitor/preferences"
import      { Session }          from "#lib/core/session/session.ts"
import      { Guard }            from "#lib/core/guards.ts"



/**
 *  The part of Capacitor's Preferences this storage needs.
 */
export type KeyValueStore = Pick<PreferencesPlugin, "get" | "set" | "remove">



/**
 *  Wrapper over `Session` to mark the version, in case the `Session` shape ever changes.
 */
export interface SavedSession
{
    version: number
    session: Session
}



export const SavedSession =
{
    is: Guard.object<SavedSession>({
        version: Guard.number,
        session: Session.is
    })
}



export class PreferencesSessionStorage implements SessionStorage
{
    private readonly STORAGE_KEY = "preferences-session"
    private readonly VERSION = 1

    private readonly preferences: KeyValueStore



    /**
     *  PreferencesSessionStorage
     */
    public constructor(preferences: KeyValueStore)
    {
        this.preferences = preferences
    }


    /**
     *  Retrieve the session from storage. If the session was saved under an older version, it clears the storage and
     *  returns `NoSession`.
     */
    public async load(): Promise<Session>
    {
        const { value } = await this.preferences.get({
            key: this.STORAGE_KEY
        })

        if (value === null)
        {
            return Session.none()
        }

        try
        {
            const stored_session: unknown = JSON.parse(value)

            if (!SavedSession.is(stored_session))
            {
                await this.clear()
                return Session.none()
            }

            if (stored_session.version !== this.VERSION)
            {
                await this.clear()
                return Session.none()
            }

            if (!Session.is(stored_session.session))
            {
                await this.clear()
                return Session.none()
            }

            return stored_session.session
        }
        catch
        {
            await this.clear()
            return Session.none()
        }
    }


    /**
     *  Save session data.
     */
    public async save(session: Session): Promise<void>
    {
        const saved_session: SavedSession = {
            version: this.VERSION,
            session: session
        }

        await this.preferences.set({
            key: this.STORAGE_KEY,
            value: JSON.stringify(saved_session)
        })
    }


    /**
     *  Clear the session data from storage.
     */
    public async clear(): Promise<void>
    {
        await this.preferences.remove({
            key: this.STORAGE_KEY
        })
    }
}
