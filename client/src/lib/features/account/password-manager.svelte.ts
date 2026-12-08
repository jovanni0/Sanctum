import type { AccountApi }      from "#lib/features/account/account-api.ts"
import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { NewPassword }     from "#lib/features/authentication/new-password.ts"



export type PasswordStatus =
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "success", account: AccountResponse, token: string }
    | { kind: "password-illegal", reason: NewPassword.ErrorReason }
    | { kind: "password-identical" }
    | { kind: "password-incorrect" }
    | { kind: "password-invalid" }
    | { kind: "no-internet" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class PasswordManager
{
    private run = 1

    private readonly isOnline:    () => boolean
    private readonly account_api: AccountApi

    public status: PasswordStatus = $state({ kind: "idle" })



    /**
     *  PasswordManager
     */
    public constructor(account_api: AccountApi, isOnline: () => boolean)
    {
        this.isOnline    = isOnline
        this.account_api = account_api
    }


    /**
     *  Update the account password.
     */
    public async update(current_password: string, new_password: string): Promise<void>
    {
        const run = ++this.run
        this.status = { kind: "saving" }

        const new_pass_result = NewPassword.parse(new_password)

        if (new_pass_result.kind === "invalid")
        {
            this.finish(run, { kind: "password-illegal", reason: new_pass_result.reason })
            return
        }

        if (new_pass_result.value === current_password)
        {
            this.finish(run, { kind: "password-identical" })
            return
        }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "no-internet" })
            return
        }

        const update_result = await this.account_api.updatePassword(current_password, new_pass_result)

        this.finish(run, update_result)
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: PasswordStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
