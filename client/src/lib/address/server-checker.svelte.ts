import type {HttpClient} from "#lib/http/http-client.ts";
import {parseAddress} from "#lib/address/parse-address.ts";
import {NetworkError, TimeoutError, UnexpectedResponseError} from "#lib/http/api-error.ts";
import type {ServerInfo} from "#lib/session/session.ts";


/**
 *  The API version the app is currently designed for. Should be checked with the server's version to ensure they match.
 */
export const API_VERSION = 1


interface PingResponse
{
    type:        string,
    name:        string,
    api_version: number,
}


export type CheckStatus =
    | "idle"
    | "checking"
    | "offline"             // device is offline
    | "invalid"             // URL/IP is not valid
    | "not-sanctum"         // the server that responded is not Sanctum
    | "server-outdated"     // server version does not match app version
    | "app-outdated"
    | "http-mismatch"       // HTTP site and HTTPS server
    | "timeout"             // the address did not response in time
    | "error"               // any other error
    | "unreachable"
    | "success"



export class ServerChecker
{
    public status: CheckStatus       = $state("idle")
    public server: ServerInfo | null = $state(null)

    private readonly http_client: HttpClient
    private readonly isOnline:    () => boolean

    private run: number = 1


    public constructor(http_client: HttpClient, isOnline: () => boolean)
    {
        this.http_client = http_client
        this.isOnline    = isOnline
    }


    public async check(input: string): Promise<void>
    {
        const run = ++this.run
        this.server = null

        const url = parseAddress(input)

        if (url.isNone())
        {
            this.status = "invalid"
            return
        }

        if (!this.isOnline())
        {
            this.status = "offline"
            return
        }

        this.status = "checking"

        try
        {
            const ping = await this.http_client.json<PingResponse>(url.value.origin, "/ping", { timeout_ms: 5000 })

            if (run !== this.run)
            {
                return
            }

            if (ping.type !== "Sanctum")
            {
                this.status = "not-sanctum"
            }
            else if (ping.api_version > API_VERSION)
            {
                this.status = "app-outdated"
            }
            else if (ping.api_version < API_VERSION)
            {
                this.status = "server-outdated"
            }
            else
            {
                this.server = {
                    base_url: url.value.origin,
                    name:     ping.name
                }
                this.status = "success"
            }
        }
        catch (error)
        {
            if (run !== this.run)
            {
                return
            }

            this.status =
                error instanceof TimeoutError            ? "timeout"     :
                error instanceof NetworkError            ? "unreachable" :
                error instanceof UnexpectedResponseError ? "not-sanctum" :
                                                           "error"
        }
    }
}
