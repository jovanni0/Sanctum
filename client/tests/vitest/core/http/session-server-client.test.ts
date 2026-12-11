import type { Guard }                    from "#lib/core/guards.ts"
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
 *  HttpClient.json() is generic (`json<type_T>`), and a vi.fn() can't be. So the mock is typed for "any guard,
 *  any result", and cast once to HttpClient["json"] when it's put into the client. SessionServerClient never
 *  looks at the result or runs the guard, so that's all these tests need.
 */
type JsonMock = Mock<(base_url: string, path: string, guard: Guard<unknown>, options?: RequestOptions) => Promise<unknown>>


interface MockHttp
{
    client: HttpClient
    json:   JsonMock
    blob:   Mock<HttpClient["blob"]>
    none:   Mock<HttpClient["none"]>
}


/** The session, plus its signOut mock on its own, so tests can check it without reading a method off the object. */
interface MockSession
{
    session: SessionManager
    signOut: Mock<() => Promise<void>>
}



const SERVER: Session.ServerInfo = { base_url: "http://10.10.10.10:7490", name: "NAS" }
const TOKEN                      = "jwt-token"


/**
 *  A guard for these tests. SessionServerClient only passes it through, so what it accepts doesn't matter;
 *  what matters is that the exact same function reaches the HttpClient.
 */
const isAnything: Guard<unknown> = (_value: unknown): _value is unknown => true



const Doubles =
{
    /**
     *  An HttpClient whose three methods succeed.
     */
    http(): MockHttp
    {
        const json: JsonMock = vi.fn<(base_url: string, path: string, guard: Guard<unknown>, options?: RequestOptions) => Promise<unknown>>()
            .mockResolvedValue({ ok: true })
        const blob = vi.fn<HttpClient["blob"]>().mockResolvedValue(new Blob(["x"]))
        const none = vi.fn<HttpClient["none"]>().mockResolvedValue()

        return { client: { json: json as HttpClient["json"], blob, none }, json, blob, none }
    },


    /**
     *  A session in a given state. Only `server`, `token` and `signOut` matter to SessionServerClient.
     */
    session(server: Session.ServerInfo | null, token: string | null): MockSession
    {
        const signOut = vi.fn<() => Promise<void>>().mockResolvedValue()

        return {
            signOut: signOut,
            session: {
                current:    { kind: "none" },
                server:     server,
                token:      token,
                connect:    vi.fn(),
                signIn:     vi.fn(),
                signOut:    signOut,
                disconnect: vi.fn(),
                updateUser: vi.fn()
            },
        }
    },


    /**
     *  The options json() received on its first call: its 4th argument (base_url, path, guard, options).
     */
    jsonOptions(json: JsonMock): RequestOptions
    {
        return json.mock.calls[0]?.[3] ?? {}
    },


    /**
     *  Void function placeholder.
     */
    voidFunction: vi.fn(),
}



describe("SessionServerClient", () =>
{
    it("without a server, throws ServerNotConfiguredError and sends nothing", async () =>
    {
        const http   = Doubles.http()
        const client = new SessionServerClient(http.client, Doubles.session(null, null).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)

        await expect(client.json("/accounts/me", isAnything)).rejects.toBeInstanceOf(ServerNotConfiguredError)
        expect(http.json).not.toHaveBeenCalled()
    })


    it("json(), blob() and none() each call the same method on the HttpClient", async () =>
    {
        const http   = Doubles.http()
        const client = new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)

        await client.json("/a", isAnything)
        await client.blob("/b")
        await client.none("/c")

        expect(http.json).toHaveBeenCalledExactlyOnceWith(SERVER.base_url, "/a", isAnything, expect.anything())
        expect(http.blob).toHaveBeenCalledExactlyOnceWith(SERVER.base_url, "/b", expect.anything())
        expect(http.none).toHaveBeenCalledExactlyOnceWith(SERVER.base_url, "/c", expect.anything())
    })


    it("json() passes the guard through to the HttpClient unchanged", async () =>
    {
        const http = Doubles.http()

        await new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)
            .json("/accounts/me", isAnything)

        expect(http.json.mock.calls[0]?.[2]).toBe(isAnything)
    })


    it("requests use the session's base URL and the given path", async () =>
    {
        const http = Doubles.http()

        await new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)
            .json("/accounts/me", isAnything)

        expect(http.json).toHaveBeenCalledWith(SERVER.base_url, "/accounts/me", isAnything, expect.anything())
    })


    it("the caller's options (method, body, timeout) are passed through", async () =>
    {
        const http = Doubles.http()

        await new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)
            .json("/books", isAnything, { method: "POST", body: { title: "Dune" }, timeout_ms: 1234 })

        expect(Doubles.jsonOptions(http.json)).toMatchObject({ method: "POST", body: { title: "Dune" }, timeout_ms: 1234 })
    })


    it("an authenticated session adds Authorization: Bearer <token>", async () =>
    {
        const http = Doubles.http()

        await new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)
            .json("/accounts/me", isAnything)

        expect(Doubles.jsonOptions(http.json).headers).toEqual({ Authorization: `Bearer ${TOKEN}` })
    })


    it("a session without a token adds no Authorization header", async () =>
    {
        const http = Doubles.http()

        await new SessionServerClient(http.client, Doubles.session(SERVER, null).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)
            .json("/ping", isAnything)

        expect(Doubles.jsonOptions(http.json).headers).not.toHaveProperty("Authorization")
    })


    it("the caller's headers are kept next to the Authorization header", async () =>
    {
        const http = Doubles.http()

        await new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction)
            .json("/books", isAnything, { headers: { "X-Test": "1" } })

        expect(Doubles.jsonOptions(http.json).headers).toEqual({ "X-Test": "1", Authorization: `Bearer ${TOKEN}` })
    })


    it("an UNAUTHORIZED error signs the session out and is still thrown", async () =>
    {
        const http    = Doubles.http()
        const { session, signOut } = Doubles.session(SERVER, TOKEN)
        const error   = new ApiError("UNAUTHORIZED", 401, "token expired")
        http.json.mockRejectedValue(error)

        await expect(new SessionServerClient(http.client, session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction).json("/books", isAnything))
            .rejects.toBe(error)
        expect(signOut).toHaveBeenCalledOnce()
    })


    it("another API error (CREDENTIALS_INVALID) doesn't sign out and is thrown", async () =>
    {
        const http    = Doubles.http()
        const { session, signOut } = Doubles.session(SERVER, TOKEN)
        const error   = new ApiError("CREDENTIALS_INVALID", 401, "wrong password")
        http.json.mockRejectedValue(error)

        await expect(new SessionServerClient(http.client, session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction).json("/accounts/me/password", isAnything))
            .rejects.toBe(error)
        expect(signOut).not.toHaveBeenCalled()
    })


    it("a non-API error (NetworkError) doesn't sign out and is thrown", async () =>
    {
        const http    = Doubles.http()
        const { session, signOut } = Doubles.session(SERVER, TOKEN)
        const error   = new NetworkError("down")
        http.json.mockRejectedValue(error)

        await expect(new SessionServerClient(http.client, session, Doubles.voidFunction, Doubles.voidFunction, Doubles.voidFunction).json("/books", isAnything))
            .rejects.toBe(error)
        expect(signOut).not.toHaveBeenCalled()
    })


    it("a SUSPENDED error calls onSuspended, doesn't sign out, and is still thrown", async () =>
    {
        const http                 = Doubles.http()
        const { session, signOut } = Doubles.session(SERVER, TOKEN)
        const onForbidden          = vi.fn()
        const onSuspended          = vi.fn()
        const onChangePassword     = vi.fn()
        const error                = new ApiError("SUSPENDED", 403, "suspended")
        const session_client       = new SessionServerClient(http.client, session, onForbidden, onSuspended, onChangePassword)
        http.json.mockRejectedValue(error)

        await expect(session_client.json("/books", isAnything)).rejects.toBe(error)
        expect(onSuspended).toHaveBeenCalledOnce()
        expect(onForbidden).not.toHaveBeenCalled()
        expect(onChangePassword).not.toHaveBeenCalled()
        expect(signOut).not.toHaveBeenCalled()
    })


    it("a FORBIDDEN error calls onForbidden, not onSuspended or onChangePassword", async () =>
    {
        const http             = Doubles.http()
        const onForbidden      = vi.fn()
        const onSuspended      = vi.fn()
        const onChangePassword = vi.fn()
        const error            = new ApiError("FORBIDDEN", 403, "admins only")
        const session_client   = new SessionServerClient(http.client, Doubles.session(SERVER, TOKEN).session, onForbidden, onSuspended, onChangePassword)
        http.json.mockRejectedValue(error)

        await expect(session_client.json("/invites", isAnything)).rejects.toBe(error)
        expect(onForbidden).toHaveBeenCalledOnce()
        expect(onSuspended).not.toHaveBeenCalled()
        expect(onChangePassword).not.toHaveBeenCalled()
    })


    it("a PASSWORD_CHANGE_REQUIRED error calls onChangePassword, doesn't sign out, and is still thrown", async () =>
    {
        const http                 = Doubles.http()
        const { session, signOut } = Doubles.session(SERVER, TOKEN)
        const onForbidden          = vi.fn()
        const onSuspended          = vi.fn()
        const onChangePassword     = vi.fn()
        const error                = new ApiError("PASSWORD_CHANGE_REQUIRED", 403, "temporary password")
        const session_client       = new SessionServerClient(http.client, session, onForbidden, onSuspended, onChangePassword)
        http.json.mockRejectedValue(error)

        await expect(session_client.json("/books", isAnything)).rejects.toBe(error)
        expect(onChangePassword).toHaveBeenCalledOnce()
        expect(onSuspended).not.toHaveBeenCalled()
        expect(onForbidden).not.toHaveBeenCalled()
        expect(signOut).not.toHaveBeenCalled()
    })
})
