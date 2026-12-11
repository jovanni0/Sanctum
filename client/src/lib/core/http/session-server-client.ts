import type { HttpClient }               from "#lib/core/http/http-client.ts"
import type { RequestOptions }           from "#lib/core/http/http-client.ts"
import type { ServerClient }             from "#lib/core/http/server-client.ts"
import type { SessionManager }           from "#lib/core/session/session-manager.ts"
import type { Guard }                    from "#lib/core/guards.ts"
import      { ApiError }                 from "#lib/core/http/api-error.ts"
import      { ServerNotConfiguredError } from "#lib/core/http/server-client.ts"



export type VoidFunction = () => void



export class SessionServerClient implements ServerClient
{
    private readonly onForbidden:      VoidFunction = () => { /* empty */ }
    private readonly onSuspended:      VoidFunction = () => { /* empty */ }
    private readonly onChangePassword: VoidFunction = () => { /* empty */ }

    private readonly client:  HttpClient
    private readonly session: SessionManager



    /**
     *  SessionServerClient
     */
    public constructor(client: HttpClient, session: SessionManager, onForbidden: VoidFunction, onSuspended: VoidFunction, onChangePassword: VoidFunction)
    {
        this.client  = client
        this.session = session

        this.onForbidden      = onForbidden
        this.onSuspended      = onSuspended
        this.onChangePassword = onChangePassword
    }


    /**
     *  Send a requests that expects a JSON response.
     */
    public async json<type_T>(path: string, guard: Guard<type_T>, options?: RequestOptions): Promise<type_T>
    {
        return await this.send(
            (base_url, request) => this.client.json<type_T>(base_url, path, guard, request),
            path,
            options
        )
    }


    /**
     *  Send a requests that expects a BLOB response.
     */
    public async blob(path: string, options?: RequestOptions): Promise<Blob>
    {
        return await this.send(
            (base_url, request) => this.client.blob(base_url, path, request),
            path,
            options
        )
    }


    /**
     *  Send a requests that expects no response.
     */
    public async none(path: string, options?: RequestOptions): Promise<void>
    {
        await this.send(
            (base_url, request) => this.client.none(base_url, path, request),
            path,
            options
        )
    }


    /**
     *  Actual fetch logic.
     */
    private async send<type_T>(
        request: (base_url: string, options: RequestOptions) => Promise<type_T>,
        path: string,
        options: RequestOptions = {}
    ): Promise<type_T>
    {
        const server = this.session.server

        if (server == null)
        {
            throw new ServerNotConfiguredError(`${path} needs a server, but none is configured`)
        }

        const base_url = server.base_url
        const token    = this.session.token

        try
        {
            return await request(base_url, {
                ...options,
                headers: {
                    ...options.headers,
                    ...(token !== null ? { Authorization: `Bearer ${token}` } : {})
                },
            })
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "UNAUTHORIZED")             void this.session.signOut()
                if (error.code === "FORBIDDEN")                void this.onForbidden()
                if (error.code === "SUSPENDED")                void this.onSuspended()
                if (error.code === "PASSWORD_CHANGE_REQUIRED") void this.onChangePassword()
            }

            throw error
        }
    }
}
