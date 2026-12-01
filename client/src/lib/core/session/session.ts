import type { AccountResponse } from "#lib/features/account/account-dtos.ts"



export type Session = Session.Authenticated | Session.Connected | Session.None

export declare namespace Session
{
    interface ServerInfo
    {
        base_url: string
        name:     string
    }

    interface None
    {
        kind: "none"
    }

    export interface Connected
    {
        kind:   "connected"
        server: ServerInfo
    }

    export interface Authenticated
    {
        kind:   "authenticated"
        server: ServerInfo
        token:  string
        user:   AccountResponse
    }
}



/**
 *  Helper function for creating `Session` objects.
 */
export const Session = {
    none(): Session.None
    {
        return { kind: "none" }
    },

    connected(server: Session.ServerInfo): Session.Connected
    {
        return { kind: "connected", server: server }
    },

    authenticated(server: Session.ServerInfo, token: string, user: AccountResponse): Session.Authenticated
    {
        return { kind: "authenticated", server: server, token: token, user: user }
    }
}
