import type {HttpClient, RequestOptions} from "#lib/http/http-client.ts";
import {ApiError} from "#lib/http/api-error.ts";
import {type ServerClient, ServerNotConfiguredError} from "#lib/http/server-client.ts";
import type {SessionManager} from "#lib/session/session-manager.ts";



export class SessionServerClient implements ServerClient
{
    private readonly client:   HttpClient
    private readonly session:  SessionManager


    public constructor(client: HttpClient, session: SessionManager)
    {
        this.client   = client
        this.session  = session
    }


    public async json<type_T>(path: string, options?: RequestOptions): Promise<type_T>
    {
        return await this.send(
            (base_url, request) => this.client.json<type_T>(base_url, path, request),
            path,
            options
        )
    }


    public async blob(path: string, options?: RequestOptions): Promise<Blob>
    {
        return await this.send(
            (base_url, request) => this.client.blob(base_url, path, request),
            path,
            options
        )
    }


    public async none(path: string, options?: RequestOptions): Promise<void>
    {
        return await this.send(
            (base_url, request) => this.client.none(base_url, path, request),
            path,
            options
        )
    }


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
        const token = this.session.token



        try
        {
            return await request(base_url, {
                ...options,
                headers: {
                    ...options.headers,
                    ...(token !== null
                            ? { Authorization: `Bearer ${token}` }
                            : {}
                    )
                },
            })
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "UNAUTHORIZED")
            {
                void this.session.signOut()
            }

            throw error
        }
    }
}
