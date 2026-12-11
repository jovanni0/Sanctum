import type { HttpClient }              from "#lib/core/http/http-client.ts"
import      { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import      { describe }                from "vitest"
import      { expect }                  from "vitest"
import      { it }                      from "vitest"
import      { vi }                      from "vitest"
import      { AuthenticationApi }       from "#lib/features/authentication/authentication-api.ts"
import      { InviteCode }              from "#lib/features/authentication/invite-code.ts"
import      { NewPassword }             from "#lib/features/authentication/new-password.ts"
import      { Username }                from "#lib/features/authentication/username.ts"
import      { DisplayName }             from "#lib/features/authentication/display-name.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { LoginResponse }           from "#lib/features/authentication/authentication-dtos.ts"
import      { SignupResponse }          from "#lib/features/authentication/authentication-dtos.ts"



const Mock =
{
    respondingWith(body: unknown): HttpClient
    {
        return {
            json: vi.fn().mockResolvedValue(body),
            blob: vi.fn(),
            none: vi.fn(),
        }
    },

    failingWith(error: Error): HttpClient
    {
        return {
            json: vi.fn().mockRejectedValue(error),
            blob: vi.fn(),
            none: vi.fn(),
        }
    },

    /**
     *  Parses input that is known to be valid; fails the test right away if it isn't.
     */
    valid<type_T extends { kind: "valid" | "invalid" }>(parsed: type_T): Extract<type_T, { kind: "valid" }>
    {
        if (parsed.kind !== "valid")
        {
            throw new Error("test setup: expected valid input")
        }

        return parsed as Extract<type_T, { kind: "valid" }>
    }
}

const BASE_URL = "http://10.10.10.10:7490"
const TOKEN    = "jwt-token"
const INVITE   = Mock.valid(InviteCode.parse("7K3M9QXZ"))
const USERNAME = Mock.valid(Username.parse("reader"))
const DISPLAY_NAME = Mock.valid(DisplayName.parse("Reader"))
const PASSWORD = Mock.valid(NewPassword.parse("password123"))
const ACCOUNT: AccountResponse = {
    id:                   "00000000-0000-0000-0000-000000000001",
    username:             "reader",
    display_name:         "Reader",
    role:                 "USER",
    password_changed_at:  "2026-01-01T00:00:00Z",
    created_at:           "2026-01-01T00:00:00Z",
    status:               "ACTIVE",
    must_change_password: false,
}

/**
 *  Errors every request maps the same way, whatever endpoint it is.
 */
const TRANSPORT_FAILURES: [string, string, Error][] = [
    ["a timeout error",              "timeout",     new TimeoutError("slow")],
    ["a network error",              "unreachable", new NetworkError("down")],
    ["another API error (INTERNAL)", "error",       new ApiError("INTERNAL", 500, "")],
    ["an unexpected response error", "error",       new UnexpectedResponseError("html")],
]



describe("AuthenticationApi.login", () =>
{
    it("sends POST /auth/login with a 10 000 ms timeout", async () =>
    {
        const http = Mock.respondingWith({ token: TOKEN })

        await new AuthenticationApi(http, BASE_URL).login("reader", "password123")

        expect(http.json).toHaveBeenCalledWith(BASE_URL, "/auth/login", LoginResponse.is, expect.objectContaining({ method: "POST", timeout_ms: 10_000 }))
    })


    it("the body is exactly { username, password }", async () =>
    {
        const http = Mock.respondingWith({ token: TOKEN })

        await new AuthenticationApi(http, BASE_URL).login("reader", "password123")

        expect(http.json).toHaveBeenCalledWith(BASE_URL, "/auth/login", LoginResponse.is, expect.objectContaining({
            body: { username: "reader", password: "password123" },
        }))
    })


    it("a successful login returns \"success\" with the token", async () =>
    {
        const http = Mock.respondingWith({ token: TOKEN })

        const outcome = await new AuthenticationApi(http, BASE_URL).login("reader", "password123")

        expect(outcome).toEqual({ kind: "success", token: TOKEN })
    })


    it("a CREDENTIALS_INVALID error returns \"invalid-credentials\"", async () =>
    {
        const http = Mock.failingWith(new ApiError("CREDENTIALS_INVALID", 401, ""))

        const outcome = await new AuthenticationApi(http, BASE_URL).login("reader", "wrong")

        expect(outcome).toEqual({ kind: "invalid-credentials" })
    })


    it.each(TRANSPORT_FAILURES)("%s returns \"%s\"", async (_name, kind, error) =>
    {
        const outcome = await new AuthenticationApi(Mock.failingWith(error), BASE_URL).login("reader", "password123")

        expect(outcome).toEqual({ kind })
    })


    it("a SUSPENDED error returns \"account-suspended\"", async () =>
    {
        const http = Mock.failingWith(new ApiError("SUSPENDED", 403, ""))

        const outcome = await new AuthenticationApi(http, BASE_URL).login("reader", "password123")

        expect(outcome).toEqual({ kind: "account-suspended" })
    })
})



describe("AuthenticationApi.signup", () =>
{
    it("sends POST /auth/signup with a 10 000 ms timeout", async () =>
    {
        const http = Mock.respondingWith({ token: TOKEN })

        await new AuthenticationApi(http, BASE_URL).signup(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(http.json).toHaveBeenCalledWith(BASE_URL, "/auth/signup", SignupResponse.is, expect.objectContaining({ method: "POST", timeout_ms: 10_000 }))
    })


    it("the body is exactly { invite_code, username, display_name, password } as plain strings", async () =>
    {
        const http = Mock.respondingWith({ token: TOKEN })

        await new AuthenticationApi(http, BASE_URL).signup(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(http.json).toHaveBeenCalledWith(BASE_URL, "/auth/signup", SignupResponse.is, expect.objectContaining({
            body: { invite_code: "7K3M9QXZ", username: "reader", display_name: "Reader", password: "password123" },
        }))
    })


    it("a successful signup returns \"success\" with the token", async () =>
    {
        const http = Mock.respondingWith({ token: TOKEN })

        const outcome = await new AuthenticationApi(http, BASE_URL).signup(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(outcome).toEqual({ kind: "success", token: TOKEN })
    })


    it.each([
        ["INVITE_INVALID",   "invite-invalid",   400],
        ["USERNAME_INVALID",     "username-invalid",     400],
        ["DISPLAY_NAME_INVALID", "display-name-invalid", 400],
        ["PASSWORD_INVALID", "password-invalid", 400],
        ["USERNAME_TAKEN",   "username-taken",   409],
    ] as const)("a %s error returns \"%s\"", async (code, kind, status) =>
    {
        const http = Mock.failingWith(new ApiError(code, status, ""))

        const outcome = await new AuthenticationApi(http, BASE_URL).signup(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(outcome).toEqual({ kind })
    })


    it.each(TRANSPORT_FAILURES)("%s returns \"%s\"", async (_name, kind, error) =>
    {
        const outcome = await new AuthenticationApi(Mock.failingWith(error), BASE_URL).signup(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(outcome).toEqual({ kind })
    })
})



describe("AuthenticationApi.account", () =>
{
    it("sends GET /accounts/me without a timeout of its own", async () =>
    {
        const http = Mock.respondingWith(ACCOUNT)

        await new AuthenticationApi(http, BASE_URL).account(TOKEN)

        expect(http.json).toHaveBeenCalledWith(BASE_URL, "/accounts/me", AccountResponse.is, expect.anything())

        const options = vi.mocked(http.json).mock.calls[0]?.[3]
        expect(options?.method ?? "GET").toBe("GET")
        expect(options?.timeout_ms).toBeUndefined()
    })


    it("the Authorization header is \"Bearer <token>\"", async () =>
    {
        const http = Mock.respondingWith(ACCOUNT)

        await new AuthenticationApi(http, BASE_URL).account(TOKEN)

        expect(http.json).toHaveBeenCalledWith(BASE_URL, "/accounts/me", AccountResponse.is, expect.objectContaining({
            headers: { Authorization: `Bearer ${TOKEN}` },
        }))
    })


    it("a valid token returns \"success\" with the account", async () =>
    {
        const outcome = await new AuthenticationApi(Mock.respondingWith(ACCOUNT), BASE_URL).account(TOKEN)

        expect(outcome).toEqual({ kind: "success", account: ACCOUNT })
    })


    it("an UNAUTHORIZED error returns \"error\"", async () =>
    {
        const http = Mock.failingWith(new ApiError("UNAUTHORIZED", 401, ""))

        const outcome = await new AuthenticationApi(http, BASE_URL).account(TOKEN)

        expect(outcome).toEqual({ kind: "error" })
    })


    it("a TEMPORARY_PASSWORD_EXPIRED error returns \"temporary-password-expired\"", async () =>
    {
        const http = Mock.failingWith(new ApiError("TEMPORARY_PASSWORD_EXPIRED", 401, ""))

        const outcome = await new AuthenticationApi(http, BASE_URL).login("reader", "k7m2xq9prt4hw8ne")

        expect(outcome).toEqual({ kind: "temporary-password-expired" })
    })


    it.each(TRANSPORT_FAILURES)("%s returns \"%s\"", async (_name, kind, error) =>
    {
        const outcome = await new AuthenticationApi(Mock.failingWith(error), BASE_URL).account(TOKEN)

        expect(outcome).toEqual({ kind })
    })


    it("a SUSPENDED error returns \"account-suspended\"", async () =>
    {
        const http = Mock.failingWith(new ApiError("SUSPENDED", 403, ""))

        const outcome = await new AuthenticationApi(http, BASE_URL).account(TOKEN)

        expect(outcome).toEqual({ kind: "account-suspended" })
    })
})
