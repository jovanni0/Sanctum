import type {HttpClient, RequestOptions} from "#lib/http/http-client.ts";
import {NetworkError, TimeoutError, UnexpectedResponseError} from "#lib/http/api-error.ts";


export interface PingScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    outcome:  "sanctum" | "old-version" | "other-app" | "not-json" | "timeout" | "unreachable"
}



export const PING_SCENARIOS: PingScenario[] = [
    { slug: "success",          name: "Sanctum server",          delay_ms: 800,  outcome: "sanctum" },
    { slug: "slow-success",     name: "Slow but OK",             delay_ms: 3500, outcome: "sanctum" },
    { slug: "version-mismatch", name: "Older server",            delay_ms: 600,  outcome: "old-version" },
    { slug: "not-sanctum",      name: "Another app on the port", delay_ms: 500,  outcome: "other-app" },
    { slug: "not-json",         name: "HTML page",               delay_ms: 500,  outcome: "not-json" },
    { slug: "timeout",          name: "No answer",               delay_ms: 5000, outcome: "timeout" },
    { slug: "unreachable",      name: "Nothing at address",      delay_ms: 300,  outcome: "unreachable" },
    { slug: "offline",          name: "Device offline",          delay_ms: 0,    outcome: "sanctum", online: false },
]


export class FakePingClient implements HttpClient
{
    public readonly scenario: PingScenario



    public constructor(scenario: PingScenario)
    {
        this.scenario = scenario
    }


    public async json<type_T>(_base_url: string, path: string, _options?: RequestOptions): Promise<type_T>
    {
        await new Promise(resolve => setTimeout(resolve, this.scenario.delay_ms))

        switch (this.scenario.outcome)
        {
            case "sanctum":     return { type: "Sanctum",  name: "Living room NAS", api_version: 1 } as type_T
            case "old-version": return { type: "Sanctum",  name: "Old server",      api_version: 0 } as type_T
            case "other-app":   return { type: "Jellyfin", name: "Media",           api_version: 1 } as type_T
            case "not-json":    throw new UnexpectedResponseError(`Expected JSON from ${path}, got 'text/html'`)
            case "timeout":     throw new TimeoutError(`No response from ${path}`)
            case "unreachable": throw new NetworkError("Could not reach server")
        }
    }

    public blob(): Promise<Blob>
    {
        throw new Error("not used by the checker")
    }


    public none(): Promise<void>
    {
        throw new Error("not used by the checker")
    }
}
