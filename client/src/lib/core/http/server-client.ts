import type { RequestOptions } from "#lib/core/http/http-client.ts"
import type { Guard }          from "#lib/core/guards.ts"



export class ServerNotConfiguredError extends Error
{}



/**
 *  Requests to the server of the current session. Paths only: the base URL and token come from the session.
 */
export interface ServerClient
{
    json<type_T>(path: string, guard: Guard<type_T>, options?: RequestOptions): Promise<type_T>
    blob(path: string, options?: RequestOptions): Promise<Blob>
    none(path: string, options?: RequestOptions): Promise<void>
}
