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
    },

    /**
     *  Checks if the provided object is structurally a valid `Session` object.
     */
    isSession(value: unknown): value is Session
    {
        if (!isRecord(value))
        {
            return false
        }

        switch (value["kind"])
        {
            case "none":          return true
            case "connected":     return Session.isServerInfo(value["server"])
            case "authenticated": return Session.isServerInfo(value["server"]) && typeof value["token"] === "string" && isAccountResponse(value["user"])
            default:              return false
        }
    },

    /**
     *  Checks if the provided object is structurally a valid `ServerInfo` object.
     */
    isServerInfo(value: unknown): value is Session.ServerInfo
    {
        return isRecord(value)
            && typeof value["base_url"] === "string"
            && typeof value["name"]     === "string"
    }
}



function isRecord(value: unknown): value is Record<string, unknown>
{
    return typeof value === "object" && value !== null && !Array.isArray(value)
}


function isAccountResponse(value: unknown): value is AccountResponse
{
    return isRecord(value)
        && typeof value["id"]         === "string"
        && typeof value["username"]   === "string"
        && (value["role"] === "USER" || value["role"] === "ADMIN")
        && typeof value["created_at"] === "string"
}
