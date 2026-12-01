import type { Session } from "#lib/core/session/session.ts"



export interface SessionStorage
{
    load(): Promise<Session>

    save(session: Session): Promise<void>

    clear(): Promise<void>
}
