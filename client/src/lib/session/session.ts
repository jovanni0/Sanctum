import type { AccountResponse } from "#lib/session/account-response.ts";



/**
 *  The basic information about a server.
 */
export interface ServerInfo
{
    base_url: string
    name:     string
}


export interface NoSession
{
    kind: "none"
}


export interface ConnectedSession
{
    kind:   "connected"
    server: ServerInfo
}


export interface AuthenticatedSession
{
    kind:   "authenticated"
    server: ServerInfo
    token:  string
    user:   AccountResponse
}


/**
 *  Helper function for creating `Session` objects.
 */
export const Session = {
    none(): NoSession
    {
        return { kind: "none" }
    },

    connected(server: ServerInfo): ConnectedSession
    {
        return { kind: "connected", server: server }
    },

    authenticated(server: ServerInfo, token: string, user: AccountResponse): AuthenticatedSession
    {
        return { kind: "authenticated", server: server, token: token, user: user }
    }
}


export type Session = NoSession | ConnectedSession | AuthenticatedSession
