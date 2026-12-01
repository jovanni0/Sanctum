import type { SessionStorage } from "#lib/core/session/session-storage.ts"
import      { Preferences }    from "@capacitor/preferences"
import      { Session }        from "#lib/core/session/session.ts"



/**
 *  Wrapper over `Session` to mark the version, in case the `Session` shape ever changes.
 */
interface SavedSession
{
    version: number
    session: Session
}



export class PreferencesSessionStorage implements SessionStorage
{
    private readonly STORAGE_KEY = "preferences-session"
    private readonly VERSION = 1



    /**
     *  Retrieve the session from storage. If the session was saved under an older version, it clears the storage and
     *  returns `NoSession`.
     */
    public async load(): Promise<Session>
    {
        const { value } = await Preferences.get({
            key: this.STORAGE_KEY
        })

        if (value === null)
        {
            return Session.none()
        }

        const stored_session: SavedSession = JSON.parse(value)

        if (stored_session.version !== this.VERSION)
        {
            await this.clear()
            return Session.none()
        }

        return stored_session.session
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

        await Preferences.set({
            key: this.STORAGE_KEY,
            value: JSON.stringify(saved_session)
        })
    }


    /**
     *  Clear the session data from storage.
     */
    public async clear(): Promise<void>
    {
        await Preferences.remove({
            key: this.STORAGE_KEY
        })
    }
}
