import type { AccountApi } from "#lib/features/account/account-api.ts"



export type AccountStatus =
    | { kind: "idle" }
    | { kind: "deleting" }
    | { kind: "success" }
    | { kind: "password-incorrect" }
    | { kind: "last-admin" }
    | { kind: "no-internet" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class AccountManager
{
    private run = 1

    private readonly isOnline:    () => boolean
    private readonly account_api: AccountApi

    public status: AccountStatus = $state({ kind: "idle" })



    /**
     *  AccountManager
     */
    public constructor(account_api: AccountApi, isOnline: () => boolean)
    {
        this.isOnline    = isOnline
        this.account_api = account_api
    }


    /**
     *  Delete the account.
     */
    public async delete(password: string): Promise<void>
    {
        const run = ++this.run
        this.status = { kind: "deleting" }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "no-internet" })
            return
        }

        const delete_result = await this.account_api.deleteAccount(password)

        this.finish(run, delete_result)
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: AccountStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
