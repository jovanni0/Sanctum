import type { AccountApi }                      from "#lib/features/account/account-api.ts"
import type { PasswordUpdateAfterResetOutcome } from "#lib/features/account/account-api.ts"
import type { AccountResponse }                 from "#lib/features/account/account-dtos.ts"
import type { Mock }                            from "vitest"
import      { describe }                        from "vitest"
import      { expect }                          from "vitest"
import      { it }                              from "vitest"
import      { vi }                              from "vitest"
import      { NewPasswordManager }              from "#lib/features/account/new-password-manager.svelte.ts"
import      { NewPassword }                     from "#lib/features/authentication/new-password.ts"



const NEW_PASSWORD = "new-password-456"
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
         *  A NewPasswordManager over a mocked AccountApi. The mock is returned so tests can program and inspect it.
         */
        setup(is_online = true): { manager: NewPasswordManager, updateResetPassword: Mock<AccountApi["updateResetPassword"]> }
        {
            const updateResetPassword = vi.fn<AccountApi["updateResetPassword"]>()
            const api                 = { updateResetPassword } as unknown as AccountApi

            return { manager: new NewPasswordManager(api, () => is_online), updateResetPassword }
        },


        /**
         *  A promise the test resolves by hand, to hold a request open.
         */
        deferred(): { promise: Promise<PasswordUpdateAfterResetOutcome>, resolve: (outcome: PasswordUpdateAfterResetOutcome) => void }
        {
            let resolve: (outcome: PasswordUpdateAfterResetOutcome) => void = () => { /* replaced below */ }
            const promise = new Promise<PasswordUpdateAfterResetOutcome>(done => { resolve = done })

            return { promise, resolve }
        },
    }



describe("NewPasswordManager: local validation", () =>
{
    it.each([
        ["too-short", "a".repeat(NewPassword.min_length - 1)],
        ["too-long",  "a".repeat(NewPassword.max_length + 1)],
    ] as const)("a %s password becomes \"password-illegal\" and sends nothing", async (reason, password) =>
    {
        const { manager, updateResetPassword } = Mock.setup()

        await manager.update(password)

        expect(manager.status).toEqual({ kind: "password-illegal", reason })
        expect(updateResetPassword).not.toHaveBeenCalled()
    })


    it("an offline device becomes \"no-internet\" and sends nothing", async () =>
    {
        const { manager, updateResetPassword } = Mock.setup(false)

        await manager.update(NEW_PASSWORD)

        expect(manager.status).toEqual({ kind: "no-internet" })
        expect(updateResetPassword).not.toHaveBeenCalled()
    })


    it("an invalid password while offline is reported as invalid first", async () =>
    {
        const { manager } = Mock.setup(false)

        await manager.update("short")

        expect(manager.status).toEqual({ kind: "password-illegal", reason: "too-short" })
    })
})



describe("NewPasswordManager: saving", () =>
{
    it("the state is \"saving\" while the request is pending", async () =>
    {
        const { manager, updateResetPassword } = Mock.setup()
        const pending                          = Mock.deferred()
        updateResetPassword.mockReturnValue(pending.promise)

        const update = manager.update(NEW_PASSWORD)

        expect(manager.status).toEqual({ kind: "saving" })

        pending.resolve({ kind: "error" })
        await update
    })


    it("the API receives the parsed password", async () =>
    {
        const { manager, updateResetPassword } = Mock.setup()
        updateResetPassword.mockResolvedValue({ kind: "error" })

        await manager.update(NEW_PASSWORD)

        expect(updateResetPassword).toHaveBeenCalledWith(NewPassword.parse(NEW_PASSWORD))
    })


    it("a success becomes \"success\" with the token and the account", async () =>
    {
        const { manager, updateResetPassword } = Mock.setup()
        updateResetPassword.mockResolvedValue({ kind: "success", token: "token-2", account: ACCOUNT })

        await manager.update(NEW_PASSWORD)

        expect(manager.status).toEqual({ kind: "success", token: "token-2", account: ACCOUNT })
    })


    it.each([
        "password-invalid",
        "password-change-not-required",
        "unreachable",
        "timeout",
        "error",
    ] as const)("a \"%s\" outcome becomes that state", async (kind) =>
    {
        const { manager, updateResetPassword } = Mock.setup()
        updateResetPassword.mockResolvedValue({ kind })

        await manager.update(NEW_PASSWORD)

        expect(manager.status).toEqual({ kind })
    })


    it("a slower earlier response doesn't overwrite a newer result", async () =>
    {
        const { manager, updateResetPassword } = Mock.setup()
        const slow                             = Mock.deferred()
        updateResetPassword
            .mockReturnValueOnce(slow.promise)
            .mockResolvedValueOnce({ kind: "success", token: "token-2", account: ACCOUNT })

        const first = manager.update(NEW_PASSWORD)
        await manager.update(NEW_PASSWORD)

        slow.resolve({ kind: "timeout" })
        await first

        expect(manager.status).toEqual({ kind: "success", token: "token-2", account: ACCOUNT })
    })
})
