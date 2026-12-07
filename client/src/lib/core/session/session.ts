import { AccountResponse } from "#lib/features/account/account-dtos.ts"
import { Guard }           from "#lib/core/guards.ts"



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

    interface Connected
    {
        kind:   "connected"
        server: ServerInfo
    }

    interface Authenticated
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
    },


    /**
     *  The authenticated session. Throws when it isn't: only read it inside an `(app)` page.
     */
    requireAuthenticated(session: Session): Session.Authenticated
    {
        if (session.kind !== "authenticated")
        {
            throw new NotAuthenticatedError()
        }

        return session
    },


    /**
     *  Checks if the provided object is structurally a valid `ServerInfo` object.
     */
    isServerInfo: Guard.object<Session.ServerInfo>({
        base_url: Guard.string,
        name:     Guard.string
    }),


    /**
     *  Checks if the provided object is structurally a valid `Session.None` object.
     */
    isNoneSession: Guard.object<Session.None>({
        kind: Guard.literal("none")
    }),


    /**
     *  Checks if the provided object is structurally a valid `Session.Connected` object.
     */
    isConnectedSession: Guard.object<Session.Connected>({
        kind:   Guard.literal("connected"),
        server: (value: unknown): value is Session.ServerInfo => Session.isServerInfo(value)
    }),


    /**
     *  Checks if the provided object is structurally a valid `Session.Authenticated` object.
     */
    isAuthenticatedSession: Guard.object<Session.Authenticated>({
        kind:   Guard.literal("authenticated"),
        server: (value: unknown): value is Session.ServerInfo => Session.isServerInfo(value),
        token:  Guard.string,
        user:   AccountResponse.is
    }),


    /**
     *  Checks if the provided object is structurally a valid `Session` object.
     */
    is: (value: unknown): value is Session =>
        Guard.oneOf(Session.isNoneSession, Session.isConnectedSession, Session.isAuthenticatedSession)(value),
}



export class NotAuthenticatedError extends Error
{ }
