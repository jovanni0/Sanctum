import type { Mock }                    from "vitest"
import      { afterEach }               from "vitest"
import      { describe }                from "vitest"
import      { expect }                  from "vitest"
import      { it }                      from "vitest"
import      { vi }                      from "vitest"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { OpenHttpClient }          from "#lib/core/http/open-http-client.ts"
import      { LoginResponse }           from "#lib/features/authentication/authentication-dtos.ts"
import      { PingResponse }            from "#lib/features/server-address/status-dtos.ts"



const BASE_URL = "http://10.10.10.10:7490"
const Mock =
{
    /**
     *  A fetch that answers every request with this body and these response options.
     */
    fetchReturning(body: BodyInit | null, init: ResponseInit = {}): Mock<typeof fetch>
    {
        return vi
            .fn<typeof fetch>()
            .mockImplementation(() => Promise.resolve(new Response(body, init)))
    },

    /**
     *  A fetch that answers with JSON.
     */
    fetchJson(value: unknown, status = 200): Mock<typeof fetch>
    {
        return Mock.fetchReturning(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } })
    },

    /**
     *  A fetch that never answers: it only settles when its signal aborts, like a request to a server that hangs.
     */
    fetchHanging(): Mock<typeof fetch>
    {
        return vi.fn<typeof fetch>((_url, init) => new Promise<Response>((_resolve, reject) =>
        {
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            init?.signal?.addEventListener("abort", () => { reject(init.signal?.reason) })
        }))
    },

    /**
     *  The RequestInit the fake fetch received on its first call.
     */
    sentInit(fetcher: Mock<typeof fetch>): RequestInit
    {
        const init = fetcher.mock.calls[0]?.[1]

        if (init === undefined)
        {
            throw new Error("test setup: fetch was not called with options")
        }

        return init
    }
}



afterEach(() => { vi.restoreAllMocks() })



describe("OpenHttpClient: the request", () =>
{
    it("sends to base_url + path", async () =>
    {
        const fetcher = Mock.fetchReturning(null, { status: 204 })

        await new OpenHttpClient(fetcher).none(BASE_URL, "/ping")

        expect(fetcher).toHaveBeenCalledWith(`${BASE_URL}/ping`, expect.anything())
    })


    it("uses GET when no method is given", async () =>
    {
        const fetcher = Mock.fetchReturning(null, { status: 204 })

        await new OpenHttpClient(fetcher).none(BASE_URL, "/ping")

        expect(Mock.sentInit(fetcher).method).toBe("GET")
    })


    it("a JSON body is stringified and sent with Content-Type: application/json", async () =>
    {
        const fetcher = Mock.fetchReturning(null, { status: 204 })

        await new OpenHttpClient(fetcher).none(BASE_URL, "/auth/login", { method: "POST", body: { username: "reader" } })

        const init = Mock.sentInit(fetcher)
        expect(init.method).toBe("POST")
        expect(init.body).toBe(JSON.stringify({ username: "reader" }))
        expect(init.headers).toEqual({ "Content-Type": "application/json" })
    })


    it("a FormData body is sent as is, without a Content-Type", async () =>
    {
        const fetcher = Mock.fetchReturning(null, { status: 204 })
        const form    = new FormData()
        form.append("cover", "data")

        await new OpenHttpClient(fetcher).none(BASE_URL, "/covers", { method: "POST", body: form })

        const init = Mock.sentInit(fetcher)
        expect(init.body).toBe(form)
        expect(init.headers).not.toHaveProperty("Content-Type")
    })


    it("without a body, no body and no Content-Type are sent", async () =>
    {
        const fetcher = Mock.fetchReturning(null, { status: 204 })

        await new OpenHttpClient(fetcher).none(BASE_URL, "/ping")

        const init = Mock.sentInit(fetcher)
        expect(init.body).toBeNull()
        expect(init.headers).not.toHaveProperty("Content-Type")
    })


    it("the caller's headers are sent along", async () =>
    {
        const fetcher = Mock.fetchReturning(null, { status: 204 })

        await new OpenHttpClient(fetcher).none(BASE_URL, "/accounts/me", { headers: { Authorization: "Bearer token" } })

        expect(Mock.sentInit(fetcher).headers).toEqual({ Authorization: "Bearer token" })
    })
})



describe("OpenHttpClient: transport failures", () =>
{
    it("a rejected fetch (TypeError) throws NetworkError", async () =>
    {
        const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch"))

        await expect(new OpenHttpClient(fetcher).none(BASE_URL, "/ping")).rejects.toBeInstanceOf(NetworkError)
    })


    it("a response slower than the timeout throws TimeoutError", async () =>
    {
        const client = new OpenHttpClient(Mock.fetchHanging())

        await expect(client.none(BASE_URL, "/ping", { timeout_ms: 20 })).rejects.toBeInstanceOf(TimeoutError)
    })


    it("the given timeout_ms is used for the timeout", async () =>
    {
        const timeout = vi.spyOn(AbortSignal, "timeout")

        await new OpenHttpClient(Mock.fetchReturning(null, { status: 204 })).none(BASE_URL, "/ping", { timeout_ms: 1234 })

        expect(timeout).toHaveBeenCalledWith(1234)
    })


    it("without timeout_ms, the default timeout (3000 ms) is used", async () =>
    {
        const timeout = vi.spyOn(AbortSignal, "timeout")

        await new OpenHttpClient(Mock.fetchReturning(null, { status: 204 })).none(BASE_URL, "/ping")

        expect(timeout).toHaveBeenCalledWith(3000)
    })


    it("a caller's abort is passed through as the original AbortError", async () =>
    {
        const controller = new AbortController()
        const request    = new OpenHttpClient(Mock.fetchHanging()).none(BASE_URL, "/ping", { signal: controller.signal })

        controller.abort()

        await expect(request).rejects.toSatisfy((error: unknown) => error instanceof DOMException && error.name === "AbortError")
    })
})



describe("OpenHttpClient: error responses", () =>
{
    it("an error with a known code throws ApiError with that code, the status and the message", async () =>
    {
        const fetcher = Mock.fetchJson({ error: "USERNAME_TAKEN", message: "Username is already taken" }, 409)

        await expect(new OpenHttpClient(fetcher).none(BASE_URL, "/auth/signup")).rejects.toSatisfy((error: unknown) =>
            error instanceof ApiError
            && error.code    === "USERNAME_TAKEN"
            && error.status  === 409
            && error.message === "Username is already taken"
        )
    })


    it("an error with an unknown code throws UnexpectedResponseError", async () =>
    {
        const fetcher = Mock.fetchJson({ error: "SOMETHING_NEW", message: "?" }, 400)

        await expect(new OpenHttpClient(fetcher).none(BASE_URL, "/ping")).rejects.toBeInstanceOf(UnexpectedResponseError)
    })


    it("an error without a JSON body (an HTML 502) throws UnexpectedResponseError", async () =>
    {
        const fetcher = Mock.fetchReturning("<html>Bad Gateway</html>", { status: 502, headers: { "Content-Type": "text/html" } })

        await expect(new OpenHttpClient(fetcher).none(BASE_URL, "/ping")).rejects.toBeInstanceOf(UnexpectedResponseError)
    })
})



describe("OpenHttpClient.json", () =>
{
    it("a JSON response is returned parsed", async () =>
    {
        const result = await new OpenHttpClient(Mock.fetchJson({ token: "t" })).json(BASE_URL, "/auth/login", LoginResponse.is)

        expect(result).toEqual({ token: "t" })
    })


    it("a Content-Type with parameters (application/json; charset=utf-8) is accepted", async () =>
    {
        const response = { type: "sanctum", name: "Test", api_version: 1 }
        const fetcher = Mock.fetchReturning(
            JSON.stringify(response),
            {
                headers: { "Content-Type": "application/json; charset=utf-8" }
            }
        )

        expect(await new OpenHttpClient(fetcher).json(BASE_URL, "/ping", PingResponse.is)).toEqual(response)
    })


    it("a response without a JSON Content-Type throws UnexpectedResponseError", async () =>
    {
        const fetcher = Mock.fetchReturning("<html></html>", { headers: { "Content-Type": "text/html" } })

        await expect(new OpenHttpClient(fetcher).json(BASE_URL, "/ping", PingResponse.is)).rejects.toBeInstanceOf(UnexpectedResponseError)
    })


    it("a malformed JSON body throws UnexpectedResponseError", async () =>
    {
        const fetcher = Mock.fetchReturning("{ not json", { headers: { "Content-Type": "application/json" } })

        await expect(new OpenHttpClient(fetcher).json(BASE_URL, "/ping", PingResponse.is)).rejects.toBeInstanceOf(UnexpectedResponseError)
    })
})



describe("OpenHttpClient.blob", () =>
{
    it("the body is returned as a Blob, with its Content-Type as the blob's type", async () =>
    {
        const fetcher = Mock.fetchReturning("png-bytes", { headers: { "Content-Type": "image/png" } })

        const blob = await new OpenHttpClient(fetcher).blob(BASE_URL, "/covers/1")

        expect(blob.type).toBe("image/png")
        expect(await blob.text()).toBe("png-bytes")
    })
})



describe("OpenHttpClient.none", () =>
{
    it("an empty success (204) resolves without a value", async () =>
    {
        const http = new OpenHttpClient(Mock.fetchReturning(null, { status: 204 }))

        // eslint-disable-next-line @typescript-eslint/no-confusing-void-expression
        const result = await http.none(BASE_URL, "/ping")

        expect(result).toBeUndefined()
    })


    it("a success with a body resolves without reading it", async () =>
    {
        const response = new Response(JSON.stringify({ ignored: true }), { headers: { "Content-Type": "application/json" } })
        const fetcher  = vi.fn<typeof fetch>().mockResolvedValue(response)

        await new OpenHttpClient(fetcher).none(BASE_URL, "/ping")

        expect(response.bodyUsed).toBe(false)
    })
})
