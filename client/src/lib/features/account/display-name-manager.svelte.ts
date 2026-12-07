import type { AccountApi }      from "#lib/features/account/account-api.ts"
import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { DisplayName }     from "#lib/features/authentication/display-name.ts"



export type DisplayNameStatus =
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "success", account: AccountResponse }
    | { kind: "invalid", reason: DisplayName.ErrorReason }   // local check
    | { kind: "display-name-invalid" }                       // the server rejected it
    | { kind: "no-internet" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class DisplayNameManager
{
    private run = 1

    private readonly isOnline:    () => boolean
    private readonly account_api: AccountApi

    public status: DisplayNameStatus = $state({ kind: "idle" })



    /**
     *  DisplayNameManager
     */
    public constructor(account_api: AccountApi, isOnline: () => boolean)
    {
        this.isOnline    = isOnline
        this.account_api = account_api
    }


    /**
     *  Update the account name.
     */
    public async update(raw: string): Promise<void>
    {
        const run = ++this.run
        this.status = { kind: "saving" }

        const display_name = DisplayName.parse(raw)

        if (display_name.kind === "invalid")
        {
            this.finish(run, { kind: "invalid", reason: display_name.reason })
            return
        }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "no-internet" })
            return
        }

        const update_result = await this.account_api.updateDisplayName(display_name)

        this.finish(run, update_result)
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: DisplayNameStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
