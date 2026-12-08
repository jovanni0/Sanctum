import type { SessionManager } from "#lib/core/session/session-manager.ts"
import type { AccountApi }     from "#lib/features/account/account-api.ts"



export class AccountSync
{
    private readonly session_manager: SessionManager
    private readonly account_api:     AccountApi

    private is_in_progress = false



    /**
     *  AccountSync
     */
    public constructor(session_manager: SessionManager, account_api: AccountApi)
    {
        this.session_manager = session_manager
        this.account_api     = account_api
    }


    /**
     *  Refreshes the stored account from the server. Offline or unreachable: keeps the stored one.
     */
    public async refresh(): Promise<void>
    {
        if (this.is_in_progress || this.session_manager.current.kind !== "authenticated")
        {
            return
        }

        this.is_in_progress = true

        const result = await this.account_api.account()

        if (result.kind === "success")
        {
            await this.session_manager.updateUser(result.account)
        }

        this.is_in_progress = false
    }
}
