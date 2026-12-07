import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { Session }         from "#lib/core/session/session.ts"



export interface SessionManager
{
    readonly current: Session
    readonly server:  Session.ServerInfo | null
    readonly token:   string | null

    connect(server: Session.ServerInfo): Promise<void>
    signIn(token: string, user: AccountResponse): Promise<void>
    signOut(): Promise<void>
    disconnect(): Promise<void>
    updateUser(user: AccountResponse): Promise<void>
}
