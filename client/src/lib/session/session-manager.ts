import type { AccountResponse }     from "#lib/session/account-response.ts"
import type { ServerInfo, Session } from "#lib/session/session.ts"



export interface SessionManager
{
    readonly current: Session
    readonly server:  ServerInfo | null
    readonly token:   string | null

    connect(server: ServerInfo): Promise<void>
    signIn(token: string, user: AccountResponse): Promise<void>
    signOut(): Promise<void>
    disconnect(): Promise<void>
}
