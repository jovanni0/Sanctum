import type { AccountOutcome }    from "#lib/features/authentication/authentication-api.ts"
import type { AuthenticationApi } from "#lib/features/authentication/authentication-api.ts"
import type { LoginOutcome }      from "#lib/features/authentication/authentication-api.ts"
import type { AccountResponse }   from "#lib/features/account/account-dtos.ts"
import type { Mock }              from "vitest"
import      { expect }            from "vitest"
import      { it }                from "vitest"
import      { vi }                from "vitest"
import      { LoginManager }      from "#lib/features/authentication/login-manager.svelte.ts"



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

const Mock =
{
    /** 
     *  A LoginManager over a mocked AuthenticationApi.
     *  The mocks are returned so tests can program and inspect them.
     */
    setup(is_online = true): {
        manager: LoginManager
        login:   Mock<AuthenticationApi["login"]>
        account: Mock<AuthenticationApi["account"]>
    }
    {
        const login   = vi.fn<AuthenticationApi["login"]>()
        const account = vi.fn<AuthenticationApi["account"]>()
        const api     = { login, account, signup: vi.fn() } as unknown as AuthenticationApi

        return {
            manager: new LoginManager(api, () => is_online),
            login,
            account
        }
    }
}



it("an offline device sets \"no-internet\" and sends no requests", async () =>
{
    const { manager, login, account } = Mock.setup(false)

    await manager.check("reader", "password123")

    expect(manager.status).toEqual({ kind: "no-internet" })
    expect(login).not.toHaveBeenCalled()
    expect(account).not.toHaveBeenCalled()
})


it("the state is \"checking\" while the login request is pending", async () =>
{
    const { manager, login, account } = Mock.setup()
    const pending = Promise.withResolvers<LoginOutcome>()
    login.mockReturnValue(pending.promise)
    account.mockResolvedValue({ kind: "success", account: ACCOUNT })

    const checking = manager.check("reader", "password123")

    expect(manager.status.kind).toBe("checking")

    pending.resolve({ kind: "success", token: "token" })
    await checking
})


it("the state is still \"checking\" while the account request is pending", async () =>
{
    const { manager, login, account } = Mock.setup()
    const pending = Promise.withResolvers<AccountOutcome>()
    login.mockResolvedValue({ kind: "success", token: "token" })
    account.mockReturnValue(pending.promise)

    const checking = manager.check("reader", "password123")
    await vi.waitFor(() => { expect(account).toHaveBeenCalled() })

    expect(manager.status.kind).toBe("checking")

    pending.resolve({ kind: "success", account: ACCOUNT })
    await checking
})


it("the account request uses the token from the login", async () =>
{
    const { manager, login, account } = Mock.setup()
    login.mockResolvedValue({ kind: "success", token: "token-from-login" })
    account.mockResolvedValue({ kind: "success", account: ACCOUNT })

    await manager.check("reader", "password123")

    expect(account).toHaveBeenCalledWith("token-from-login")
})


it("a successful login and account request set \"success\" with the token and account", async () =>
{
    const { manager, login, account } = Mock.setup()
    login.mockResolvedValue({ kind: "success", token: "token" })
    account.mockResolvedValue({ kind: "success", account: ACCOUNT })

    await manager.check("reader", "password123")

    expect(manager.status).toEqual({ kind: "success", token: "token", account: ACCOUNT })
})


it.each([
    "invalid-credentials",
    "account-suspended",
    "temporary-password-expired",
] as const)("a failed login with \"%s\" doesn't request the account", async (kind) =>
{
    const { manager, login, account } = Mock.setup()
    login.mockResolvedValue({ kind })

    await manager.check("reader", "wrong")

    expect(account).not.toHaveBeenCalled()
})


it.each([
    "invalid-credentials",
    "account-suspended",
    "temporary-password-expired",
    "unreachable",
    "timeout",
    "error",
] as const)("a failed login with \"%s\" becomes that state", async (kind) =>
{
    const { manager, login } = Mock.setup()
    login.mockResolvedValue({ kind })

    await manager.check("reader", "password123")

    expect(manager.status).toEqual({ kind })
})


it.each([
    "account-suspended",
    "unreachable",
    "timeout",
    "error",
] as const)("a failed account request with \"%s\" becomes that state", async (kind) =>
{
    const { manager, login, account } = Mock.setup()
    login.mockResolvedValue({ kind: "success", token: "token" })
    account.mockResolvedValue({ kind })

    await manager.check("reader", "password123")

    expect(manager.status).toEqual({ kind })
})


it("a slower earlier login response doesn't overwrite a newer result", async () =>
{
    const { manager, login, account } = Mock.setup()
    const first = Promise.withResolvers<LoginOutcome>()
    login
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce({ kind: "success", token: "second-token" })
    account.mockResolvedValue({ kind: "success", account: ACCOUNT })

    const first_check = manager.check("first", "password123")
    await manager.check("second", "password123")

    first.resolve({ kind: "timeout" })
    await first_check

    expect(manager.status).toEqual({ kind: "success", token: "second-token", account: ACCOUNT })
})


it("a slower earlier account response doesn't overwrite a newer result", async () =>
{
    const { manager, login, account } = Mock.setup()
    const first = Promise.withResolvers<AccountOutcome>()
    login.mockResolvedValue({ kind: "success", token: "token" })
    account
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce({ kind: "success", account: ACCOUNT })

    const first_check = manager.check("first", "password123")
    await vi.waitFor(() => { expect(account).toHaveBeenCalledTimes(1) })

    await manager.check("second", "password123")

    first.resolve({ kind: "timeout" })
    await first_check

    expect(manager.status).toEqual({ kind: "success", token: "token", account: ACCOUNT })
})
