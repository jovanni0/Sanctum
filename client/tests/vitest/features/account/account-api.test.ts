import type { ServerClient }            from "#lib/core/http/server-client.ts"
import type { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import      { describe }                from "vitest"
import      { expect }                  from "vitest"
import      { it }                      from "vitest"
import      { vi }                      from "vitest"
import      { AccountApi }              from "#lib/features/account/account-api.ts"
import      { PasswordUpdateResponse }  from "#lib/features/account/account-dtos.ts"
import      { NewPassword }             from "#lib/features/authentication/new-password.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"



const Mock =
    {
        respondingWith(body: unknown): ServerClient
        {
            return {
                json: vi.fn().mockResolvedValue(body),
                blob: vi.fn(),
                none: vi.fn(),
            }
        },

        failingWith(error: Error): ServerClient
        {
            return {
                json: vi.fn().mockRejectedValue(error),
                blob: vi.fn(),
                none: vi.fn(),
            }
        },

        /**
         *  Parses a password known to be valid; fails the test right away if it isn't.
         */
        valid(raw: string): NewPassword.Valid
        {
            const parsed = NewPassword.parse(raw)

            if (parsed.kind !== "valid")
            {
                throw new Error("test setup: expected a valid password")
            }

            return parsed
        },
    }

const NEW_PASSWORD = Mock.valid("new-password-456")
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
const RESPONSE: PasswordUpdateResponse = { token: "token-2", account: ACCOUNT }

/**
 *  Errors every request maps the same way, whatever endpoint it is.
 */
const TRANSPORT_FAILURES: [string, string, Error][] = [
    ["a timeout error",              "timeout",     new TimeoutError("slow")],
    ["a network error",              "unreachable", new NetworkError("down")],
    ["another API error (INTERNAL)", "error",       new ApiError("INTERNAL", 500, "")],
    ["an unexpected response error", "error",       new UnexpectedResponseError("html")],
]



describe("AccountApi.updateResetPassword", () =>
{
    it("sends POST /accounts/me/password/complete-reset with the long timeout", async () =>
    {
        const client = Mock.respondingWith(RESPONSE)
        const api    = new AccountApi(client)

        await api.updateResetPassword(NEW_PASSWORD)

        expect(client.json).toHaveBeenCalledWith(
            "/accounts/me/password/complete-reset",
            PasswordUpdateResponse.is,
            expect.objectContaining({ method: "POST", timeout_ms: api.long_timeout_ms }),
        )
    })


    it("the body is exactly { new_password }, without a current password", async () =>
    {
        const client = Mock.respondingWith(RESPONSE)

        await new AccountApi(client).updateResetPassword(NEW_PASSWORD)

        const options = vi.mocked(client.json).mock.calls[0]?.[2]
        expect(options?.body).toEqual({ new_password: NEW_PASSWORD.value })
    })


    it("a success returns \"success\" with the token and the account", async () =>
    {
        const outcome = await new AccountApi(Mock.respondingWith(RESPONSE)).updateResetPassword(NEW_PASSWORD)

        expect(outcome).toEqual({ kind: "success", token: "token-2", account: ACCOUNT })
    })


    it.each([
        ["PASSWORD_INVALID",             400, "password-invalid"],
        ["PASSWORD_CHANGE_NOT_REQUIRED", 409, "password-change-not-required"],
    ] as const)("a %s error returns \"%s\"", async (code, status, kind) =>
    {
        const outcome = await new AccountApi(Mock.failingWith(new ApiError(code, status, ""))).updateResetPassword(NEW_PASSWORD)

        expect(outcome).toEqual({ kind })
    })


    it.each(TRANSPORT_FAILURES)("%s returns \"%s\"", async (_name, kind, error) =>
    {
        const outcome = await new AccountApi(Mock.failingWith(error)).updateResetPassword(NEW_PASSWORD)

        expect(outcome).toEqual({ kind })
    })
})
