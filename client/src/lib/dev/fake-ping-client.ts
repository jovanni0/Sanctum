import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { HttpClient }              from "#lib/core/http/http-client.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"



export interface PingScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    outcome:  "sanctum" | "old-version" | "new-version" | "other-app" | "not-json" | "server-error" | "timeout" | "unreachable"
    address?: string     // what the gallery types into the field; defaults to a LAN address
    submit?:  boolean    // whether the gallery submits the form; defaults to true
}



export const PING_SCENARIOS: PingScenario[] = [
    { slug: "idle",             name: "idle: nothing submitted",                delay_ms: 0,    outcome: "sanctum", submit: false },
    { slug: "success",          name: "success: Sanctum server on the LAN",     delay_ms: 800,  outcome: "sanctum" },
    { slug: "slow-success",     name: "checking: slow but OK (3.5 s)",          delay_ms: 3500, outcome: "sanctum" },
    { slug: "public-http",      name: "public-http: internet server over HTTP", delay_ms: 800, outcome: "sanctum", address: "http://example.com" },
    { slug: "invalid",          name: "invalid: an address with a path",        delay_ms: 0,    outcome: "sanctum", address: "http://192.168.1.10/books" },
    { slug: "unreachable",      name: "unreachable: nothing at the address",    delay_ms: 300,  outcome: "unreachable" },
    { slug: "timeout",          name: "timeout: no answer",                     delay_ms: 5000, outcome: "timeout" },
    { slug: "not-sanctum",      name: "not-sanctum: another app on the port",   delay_ms: 500,  outcome: "other-app" },
    { slug: "not-json",         name: "not-sanctum: an HTML page",              delay_ms: 500,  outcome: "not-json" },
    { slug: "server-outdated",  name: "server-outdated: older server",          delay_ms: 600,  outcome: "old-version" },
    { slug: "app-outdated",     name: "app-outdated: newer server",             delay_ms: 600,  outcome: "new-version" },
    { slug: "error",            name: "error: server error (500)",              delay_ms: 500,  outcome: "server-error" },
    { slug: "offline",          name: "offline: device offline",                delay_ms: 0,    outcome: "sanctum", online: false },
]



export class FakePingClient implements HttpClient
{
    public readonly scenario: PingScenario



    /**
     *  FakePingClient
     */
    public constructor(scenario: PingScenario)
    {
        this.scenario = scenario
    }


    /**
     *  Fakes the `ping/` request based on the chosen scenario.
     */
    public async json<type_T>(_base_url: string, path: string, guard: Guard<type_T>, _options?: RequestOptions): Promise<type_T>
    {
        await Fake.wait(this.scenario.delay_ms)

        switch (this.scenario.outcome)
        {
            case "sanctum":     return Fake.checkGuard(path, guard, { type: "Sanctum",  name: "Living room NAS", api_version: 1 })
            case "old-version": return Fake.checkGuard(path, guard, { type: "Sanctum",  name: "Old server",      api_version: 0 })
            case "new-version": return Fake.checkGuard(path, guard, { type: "Sanctum",  name: "New server",      api_version: 99 })
            case "other-app":   return Fake.checkGuard(path, guard, { type: "Jellyfin", name: "Media",           api_version: 1 })

            case "not-json":     throw new UnexpectedResponseError(`Expected JSON from ${path}, got 'text/html'`)
            case "server-error": throw new ApiError("INTERNAL", 500, "Internal server error")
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
