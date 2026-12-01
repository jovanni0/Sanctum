import type { SessionStorage } from "#lib/core/session/session-storage.ts"
import      { Session }        from "#lib/core/session/session.ts"



/**
 *  Keeps the session only in memory. For dev scenarios and tests: nothing reaches the device's storage.
 */
export class MemorySessionStorage implements SessionStorage
{
    private stored: Session


    /**
     * MemorySessionStorage
     */
    public constructor(initial: Session = Session.none())
    {
        this.stored = initial
    }


    public load(): Promise<Session>
    {
        return Promise.resolve(this.stored)
    }


    public save(session: Session): Promise<void>
    {
        this.stored = session
        return Promise.resolve()
    }


    public clear(): Promise<void>
    {
        this.stored = Session.none()
        return Promise.resolve()
    }
}
