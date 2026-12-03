import type { HttpClient }              from "#lib/core/http/http-client.ts"
import      { PingResponse }            from "#lib/features/server-address/status-dtos.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"



export type PingOutcome =
    | { kind: "sanctum", name: string }
    | { kind: "not-sanctum" }
    | { kind: "app-outdated" }
    | { kind: "server-outdated" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



/**
 *  The API version the app is currently designed for. Should be checked with the server's version to ensure they match.
 */
export const API_VERSION = 1




export class StatusApi
{
    private readonly http_client: HttpClient



    /**
     *  StatusApi
     */
    public constructor(http_client: HttpClient)
    {
        this.http_client = http_client
    }


    /**
     *  Pings the provided URL and interprets the result.
     */
    public async ping(base_url: string): Promise<PingOutcome>
    {
        try
        {
            const ping = await this.http_client.json<PingResponse>(
                base_url,
                "/ping",
                PingResponse.is,
                {
                    timeout_ms: 5000
                }
            )

            if (ping.type !== "Sanctum")        return { kind: "not-sanctum" }
            if (ping.api_version > API_VERSION) return { kind: "app-outdated" }
            if (ping.api_version < API_VERSION) return { kind: "server-outdated" }

            return { kind: "sanctum", name: ping.name }
        }
        catch (error)
        {
            if (error instanceof TimeoutError)            return { kind: "timeout" }
            if (error instanceof NetworkError)            return { kind: "unreachable" }
            if (error instanceof UnexpectedResponseError) return { kind: "not-sanctum" }

            return { kind: "error" }
        }
    }
}
