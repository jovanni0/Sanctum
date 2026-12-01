import type { HttpClient }               from "#lib/core/http/http-client.ts"
import type { RequestOptions }           from "#lib/core/http/http-client.ts"
import type { Session }                  from "#lib/core/session/session.ts"
import type { SessionManager }           from "#lib/core/session/session-manager.ts"
import type { Mock }                     from "vitest"
import      { describe }                 from "vitest"
import      { expect }                   from "vitest"
import      { it }                       from "vitest"
import      { vi }                       from "vitest"
import      { ApiError }                 from "#lib/core/http/api-error.ts"
import      { NetworkError }             from "#lib/core/http/api-error.ts"
import      { ServerNotConfiguredError } from "#lib/core/http/server-client.ts"
import      { SessionServerClient }      from "#lib/core/http/session-server-client.ts"



/**
 *  `json()` is generic, which a mock can't be: its mock returns `unknown`, and the client casts it back.
 */
type JsonMock = Mock<(base_url: string, path: string, options?: RequestOptions) => Promise<unknown>>

interface MockHttp
{
    client: HttpClient
    json:   JsonMock
    blob:   Mock<HttpClient["blob"]>
    none:   Mock<HttpClient["none"]>
}



const SERVER: Session.ServerInfo = { base_url: "http://10.10.10.10:7490", name: "NAS" }
const TOKEN = "jwt-token"
const Mock  =
{
    /**
     *  A session in a given state. Only `server`, `token` and `signOut` matter to SessionServerClient.
     */
    sessionWith(server: Session.ServerInfo | null, token: string | null): SessionManager & { signOut: Mock<() => Promise<void>> }
    {
        return {
            current:    { kind: "none" },
            server:     server,
            token:      token,
            connect:    vi.fn(),
            signIn:     vi.fn(),
            signOut:    vi.fn<() => Promise<void>>().mockResolvedValue(),
            disconnect: vi.fn(),
        }
    },

    /**
     *  The options the mocked HttpClient method received on its first call.
     */
    sentOptions(method: JsonMock): RequestOptions
    {
        return method.mock.calls[0]?.[2] ?? {}
    },

    /**
     *  An HttpClient whose three methods succeed by default.
     */
    mockHttp(): MockHttp
    {
        const json: JsonMock = vi.fn<(base_url: string, path: string, options?: RequestOptions) => Promise<unknown>>().mockResolvedValue({ ok: true })
        const blob = vi.fn<HttpClient["blob"]>().mockResolvedValue(new Blob(["x"]))
        const none = vi.fn<HttpClient["none"]>().mockResolvedValue()

        return { client: { json: json as HttpClient["json"], blob, none }, json, blob, none }
    }
}



describe("SessionServerClient", () =>
{
    it("without a server, throws ServerNotConfiguredError and sends nothing", async () =>
    {
        const http   = Mock.mockHttp()
        const client = new SessionServerClient(http.client, Mock.sessionWith(null, null))

        await expect(client.json("/accounts/me")).rejects.toBeInstanceOf(ServerNotConfiguredError)
        expect(http.json).not.toHaveBeenCalled()
    })


    it("json(), blob() and none() each call the same method on the HttpClient", async () =>
    {
        const http   = Mock.mockHttp()
        const client = new SessionServerClient(http.client, Mock.sessionWith(SERVER, TOKEN))

        await client.json("/a")
        await client.blob("/b")
        await client.none("/c")

        expect(http.json).toHaveBeenCalledExactlyOnceWith(SERVER.base_url, "/a", expect.anything())
        expect(http.blob).toHaveBeenCalledExactlyOnceWith(SERVER.base_url, "/b", expect.anything())
        expect(http.none).toHaveBeenCalledExactlyOnceWith(SERVER.base_url, "/c", expect.anything())
    })


    it("requests use the session's base URL and the given path", async () =>
    {
        const http = Mock.mockHttp()

        await new SessionServerClient(http.client, Mock.sessionWith(SERVER, TOKEN)).json("/accounts/me")

        expect(http.json).toHaveBeenCalledWith(SERVER.base_url, "/accounts/me", expect.anything())
    })


    it("the caller's options (method, body, timeout) are passed through", async () =>
    {
        const http = Mock.mockHttp()

        await new SessionServerClient(http.client, Mock.sessionWith(SERVER, TOKEN))
            .json("/books", { method: "POST", body: { title: "Dune" }, timeout_ms: 1234 })

        expect(Mock.sentOptions(http.json)).toMatchObject({ method: "POST", body: { title: "Dune" }, timeout_ms: 1234 })
    })


    it("an authenticated session adds Authorization: Bearer <token>", async () =>
    {
        const http = Mock.mockHttp()

        await new SessionServerClient(http.client, Mock.sessionWith(SERVER, TOKEN)).json("/accounts/me")

        expect(Mock.sentOptions(http.json).headers).toEqual({ Authorization: `Bearer ${TOKEN}` })
    })


    it("a session without a token adds no Authorization header", async () =>
    {
        const http = Mock.mockHttp()

        await new SessionServerClient(http.client, Mock.sessionWith(SERVER, null)).json("/ping")

        expect(Mock.sentOptions(http.json).headers).not.toHaveProperty("Authorization")
    })


    it("the caller's headers are kept next to the Authorization header", async () =>
    {
        const http = Mock.mockHttp()

        await new SessionServerClient(http.client, Mock.sessionWith(SERVER, TOKEN)).json("/books", { headers: { "X-Test": "1" } })

        expect(Mock.sentOptions(http.json).headers).toEqual({ "X-Test": "1", Authorization: `Bearer ${TOKEN}` })
    })


    it("an UNAUTHORIZED error signs the session out and is still thrown", async () =>
    {
        const http    = Mock.mockHttp()
        const session = Mock.sessionWith(SERVER, TOKEN)
        const error   = new ApiError("UNAUTHORIZED", 401, "token expired")
        http.json.mockRejectedValue(error)

        await expect(new SessionServerClient(http.client, session).json("/books")).rejects.toBe(error)
        expect(session.signOut).toHaveBeenCalledOnce()
    })


    it("another API error (CREDENTIALS_INVALID) doesn't sign out and is thrown", async () =>
    {
        const http    = Mock.mockHttp()
        const session = Mock.sessionWith(SERVER, TOKEN)
        const error   = new ApiError("CREDENTIALS_INVALID", 401, "wrong password")
        http.json.mockRejectedValue(error)

        await expect(new SessionServerClient(http.client, session).json("/accounts/me/password")).rejects.toBe(error)
        expect(session.signOut).not.toHaveBeenCalled()
    })


    it("a non-API error (NetworkError) doesn't sign out and is thrown", async () =>
    {
        const http    = Mock.mockHttp()
        const session = Mock.sessionWith(SERVER, TOKEN)
        const error   = new NetworkError("down")
        http.json.mockRejectedValue(error)

        await expect(new SessionServerClient(http.client, session).json("/books")).rejects.toBe(error)
        expect(session.signOut).not.toHaveBeenCalled()
    })
})
