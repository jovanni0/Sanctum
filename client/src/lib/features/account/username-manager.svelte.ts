import type { AccountApi }      from "#lib/features/account/account-api.ts"
import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { Username }        from "#lib/features/authentication/username.ts"



export type UsernameStatus =
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "success", account: AccountResponse }
    | { kind: "invalid", reason: Username.ErrorReason }   // local check
    | { kind: "username-invalid" }                        // the server rejected it
    | { kind: "username-taken" }
    | { kind: "password-incorrect" }
    | { kind: "no-internet" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class UsernameManager
{
    private run = 1

    private readonly isOnline:    () => boolean
    private readonly account_api: AccountApi

    public status: UsernameStatus = $state({ kind: "idle" })



    /**
     *  UsernameManager
     */
    public constructor(account_api: AccountApi, isOnline: () => boolean)
    {
        this.isOnline    = isOnline
        this.account_api = account_api
    }


    /**
     *  Update the account username.
     */
    public async update(raw_username: string, raw_password: string): Promise<void>
    {
        const run = ++this.run
        this.status = { kind: "saving" }

        const username = Username.parse(raw_username)

        if (username.kind === "invalid")
        {
            this.finish(run, { kind: "invalid", reason: username.reason })
            return
        }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "no-internet" })
            return
        }

        const update_result = await this.account_api.updateUsername(username, raw_password)

        this.finish(run, update_result)
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: UsernameStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
