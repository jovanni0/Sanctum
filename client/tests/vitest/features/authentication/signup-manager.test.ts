import type { AuthenticationApi } from "#lib/features/authentication/authentication-api.ts"
import type { SignupOutcome }     from "#lib/features/authentication/authentication-api.ts"
import type { AccountResponse }   from "#lib/features/account/account-dtos.ts"
import type { Mock }              from "vitest"
import      { expect }            from "vitest"
import      { describe }          from "vitest"
import      { it }                from "vitest"
import      { vi }                from "vitest"
import      { SignupManager }     from "#lib/features/authentication/signup-manager.svelte.ts"



const INVITE   = "7K3M9QXZ"
const USERNAME     = "reader"
const DISPLAY_NAME = "Reader"
const PASSWORD = "password123"
const ACCOUNT: AccountResponse = {
    id:                   "00000000-0000-0000-0000-000000000002",
    username:             USERNAME,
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
     *  A SignupManager over a mocked AuthenticationApi. The mocks are returned so tests can program and inspect them.
     */
    setup(is_online = true): {
        manager: SignupManager
        signup:  Mock<AuthenticationApi["signup"]>
        account: Mock<AuthenticationApi["account"]>
    }
    {
        const signup  = vi.fn<AuthenticationApi["signup"]>()
        const account = vi.fn<AuthenticationApi["account"]>()
        const api     = { signup, account, login: vi.fn() } as unknown as AuthenticationApi

        return {
            manager: new SignupManager(api, () => is_online),
            signup,
            account
        }
    }
}




describe("local validation", () =>
{
    it("a bad invite sets \"invalid-credentials\" with the invite reason", async () =>
    {
        const { manager } = Mock.setup()

        await manager.check("7K3M", USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status).toEqual({ kind: "invalid-credentials", invite_error: "too-short", username_error: "none", display_name_error: "none", password_error: "none" })
    })


    it("a bad username sets \"invalid-credentials\" with the username reason", async () =>
    {
        const { manager } = Mock.setup()

        await manager.check(INVITE, "re@der", DISPLAY_NAME, PASSWORD)

        expect(manager.status).toEqual({ kind: "invalid-credentials", invite_error: "none", username_error: "illegal-character", display_name_error: "none", password_error: "none" })
    })


    it("a bad password sets \"invalid-credentials\" with the password reason", async () =>
    {
        const { manager } = Mock.setup()

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, "short")

        expect(manager.status).toEqual({ kind: "invalid-credentials", invite_error: "none", username_error: "none", display_name_error: "none", password_error: "too-short" })
    })


    it("a bad display name sets \"invalid-credentials\" with the display name reason", async () =>
    {
        const { manager } = Mock.setup()

        await manager.check(INVITE, USERNAME, "   ", PASSWORD)

        expect(manager.status).toEqual({ kind: "invalid-credentials", invite_error: "none", username_error: "none", display_name_error: "empty", password_error: "none" })
    })


    it("the display name is sent normalized", async () =>
    {
        const { manager, signup, account } = Mock.setup()
        signup.mockResolvedValue({ kind: "success", token: "token" })
        account.mockResolvedValue({ kind: "success", account: ACCOUNT })

        await manager.check(INVITE, USERNAME, "  Big   Bad John ", PASSWORD)

        expect(signup).toHaveBeenCalledWith(expect.anything(), expect.anything(), { kind: "valid", value: "Big Bad John" }, expect.anything())
    })


    it("several bad fields set all their reasons at once", async () =>
    {
        const { manager } = Mock.setup()

        await manager.check("7K3M", "re@der", DISPLAY_NAME, "short")

        expect(manager.status).toEqual({ kind: "invalid-credentials", invite_error: "too-short", username_error: "illegal-character", display_name_error: "none", password_error: "too-short" })
    })


    it("invalid fields send no requests", async () =>
    {
        const { manager, signup, account } = Mock.setup()

        await manager.check("7K3M", USERNAME, DISPLAY_NAME, PASSWORD)

        expect(signup).not.toHaveBeenCalled()
        expect(account).not.toHaveBeenCalled()
    })


    it("invalid fields on an offline device set \"invalid-credentials\", not \"no-internet\"", async () =>
    {
        const { manager } = Mock.setup(false)

        await manager.check("7K3M", USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status.kind).toBe("invalid-credentials")
    })


    it("valid fields on an offline device set \"no-internet\" and send no requests", async () =>
    {
        const { manager, signup } = Mock.setup(false)

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status).toEqual({ kind: "no-internet" })
        expect(signup).not.toHaveBeenCalled()
    })


    it(`the cleaned values are sent (invite "7k3m-9qxz" is sent as "${INVITE}")`, async () =>
    {
        const { manager, signup, account } = Mock.setup()
        signup.mockResolvedValue({ kind: "success", token: "token" })
        account.mockResolvedValue({ kind: "success", account: ACCOUNT })

        await manager.check(" 7k3m-9qxz ", USERNAME, DISPLAY_NAME, PASSWORD)

        expect(signup).toHaveBeenCalledWith(
            { kind: "valid", value: INVITE },
            { kind: "valid", value: USERNAME },
            { kind: "valid", value: DISPLAY_NAME },
            { kind: "valid", value: PASSWORD },
        )
    })
})



describe("requests", () =>
{
    it("the state is \"checking\" while the signup request is pending", async () =>
    {
        const { manager, signup, account } = Mock.setup()
        const pending = Promise.withResolvers<SignupOutcome>()
        signup.mockReturnValue(pending.promise)
        account.mockResolvedValue({ kind: "success", account: ACCOUNT })

        const checking = manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status.kind).toBe("checking")

        pending.resolve({ kind: "success", token: "token" })
        await checking
    })


    it("the account request uses the token from the signup", async () =>
    {
        const { manager, signup, account } = Mock.setup()
        signup.mockResolvedValue({ kind: "success", token: "token-from-signup" })
        account.mockResolvedValue({ kind: "success", account: ACCOUNT })

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(account).toHaveBeenCalledWith("token-from-signup")
    })


    it("a successful signup and account request set \"success\" with the token and account", async () =>
    {
        const { manager, signup, account } = Mock.setup()
        signup.mockResolvedValue({ kind: "success", token: "token" })
        account.mockResolvedValue({ kind: "success", account: ACCOUNT })

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status).toEqual({ kind: "success", token: "token", account: ACCOUNT })
    })


    it("a failed signup doesn't request the account", async () =>
    {
        const { manager, signup, account } = Mock.setup()
        signup.mockResolvedValue({ kind: "username-taken" })

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(account).not.toHaveBeenCalled()
    })


    it.each([
        "invite-invalid",
        "username-invalid",
        "password-invalid",
        "username-taken",
        "unreachable",
        "timeout",
        "error",
    ] as const)("a failed signup with \"%s\" becomes that state", async (kind) =>
    {
        const { manager, signup } = Mock.setup()
        signup.mockResolvedValue({ kind })

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status).toEqual({ kind })
    })


    it.each([
        "unreachable",
        "timeout",
        "error",
    ] as const)("a failed account request with \"%s\" becomes that state", async (kind) =>
    {
        const { manager, signup, account } = Mock.setup()
        signup.mockResolvedValue({ kind: "success", token: "token" })
        account.mockResolvedValue({ kind })

        await manager.check(INVITE, USERNAME, DISPLAY_NAME, PASSWORD)

        expect(manager.status).toEqual({ kind })
    })


    it("a slower earlier signup response doesn't overwrite a newer result", async () =>
    {
        const { manager, signup, account } = Mock.setup()
        const first = Promise.withResolvers<SignupOutcome>()
        signup
            .mockReturnValueOnce(first.promise)
            .mockResolvedValueOnce({ kind: "success", token: "second-token" })
        account.mockResolvedValue({ kind: "success", account: ACCOUNT })

        const first_check = manager.check(INVITE, "first", DISPLAY_NAME, PASSWORD)
        await manager.check(INVITE, "second", DISPLAY_NAME, PASSWORD)

        first.resolve({ kind: "timeout" })
        await first_check

        expect(manager.status).toEqual({ kind: "success", token: "second-token", account: ACCOUNT })
    })
})
