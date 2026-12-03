import type { HttpClient }              from "#lib/core/http/http-client.ts"
import      { expect }                  from "vitest"
import      { vi }                      from "vitest"
import      { it }                      from "vitest"
import      { API_VERSION }             from "#lib/features/server-address/status-api.ts"
import      { StatusApi }               from "#lib/features/server-address/status-api.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { PingResponse }            from "#lib/features/server-address/status-dtos.ts"



const BASE_URL = "http://10.10.10.10:7490"
const Mock =
{
    respondingWith(body: unknown): HttpClient
    {
        return {
            json: vi.fn().mockResolvedValue(body),
            blob: vi.fn(),
            none: vi.fn()
        }
    },

    failingWith(error: Error): HttpClient
    {
        return {
            json: vi.fn().mockRejectedValue(error),
            blob: vi.fn(),
            none: vi.fn()
        }
    }
}



it("pings /ping with a 5000 ms timeout", async () =>
{
    const http = Mock.respondingWith({ type: "Sanctum", name: "NAS", api_version: API_VERSION })

    await new StatusApi(http).ping(BASE_URL)

    expect(http.json).toHaveBeenCalledWith(BASE_URL, "/ping", PingResponse.is, expect.objectContaining({ timeout_ms: 5000 }))
})


it("a Sanctum response with the same API version returns the server name", async () =>
{
    const http = Mock.respondingWith({ type: "Sanctum", name: "NAS", api_version: API_VERSION })

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "sanctum", name: "NAS" })
})


it("a server API version above the app's returns \"app-outdated\"", async () =>
{
    const http = Mock.respondingWith({ type: "Sanctum", name: "NAS", api_version: API_VERSION + 1 })

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "app-outdated" })
})


it("a server API version below the app's returns \"server-outdated\"", async () =>
{
    const http = Mock.respondingWith({ type: "Sanctum", name: "NAS", api_version: API_VERSION - 1 })

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "server-outdated" })
})


it("a response with another type returns \"not-sanctum\"", async () =>
{
    const http = Mock.respondingWith("other-response")

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "not-sanctum" })
})


it("a JSON response without a type returns \"not-sanctum\"", async () =>
{
    const http = Mock.respondingWith({ name: "NAS", api_version: API_VERSION })

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "not-sanctum" })
})


it("a timeout error returns \"timeout\"", async () =>
{
    const http = Mock.failingWith(new TimeoutError())

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "timeout" })
})


it("a network error returns \"unreachable\"", async () =>
{
    const http = Mock.failingWith(new NetworkError())

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "unreachable" })
})


it("an unexpected response error returns \"not-sanctum\"", async () =>
{
    const http = Mock.failingWith(new UnexpectedResponseError())

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "not-sanctum" })
})


it("an API error returns \"error\"", async () =>
{
    const http = Mock.failingWith(new Error())

    const result = await new StatusApi(http).ping(BASE_URL)

    expect(result).toEqual({ kind: "error" })
})
