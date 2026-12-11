import type { AuthenticationApi } from "#lib/features/authentication/authentication-api.ts"
import type { AccountResponse }   from "#lib/features/account/account-dtos.ts"



export type LoginStatus =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "success", token: string, account: AccountResponse }
    | { kind: "no-internet" }
    | { kind: "invalid-credentials" }
    | { kind: "account-suspended" }
    | { kind: "temporary-password-expired" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



/**
 * Logic for the `/login` page.
 */
export class LoginManager
{
    private readonly isOnline: () => boolean
    private readonly auth_api: AuthenticationApi

    private run = 0

    public status: LoginStatus = $state({ kind: "idle" })


    /**
     *  LoginManager
     */
    public constructor(auth_api: AuthenticationApi, isOnline: () => boolean)
    {
        this.isOnline = isOnline
        this.auth_api = auth_api
    }


    /**
     *  Logs in and fetches the account.
     */
    public async check(username: string, password: string): Promise<void>
    {
        const run   = ++this.run
        this.status = { kind: "checking" }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "no-internet" })
            return
        }

        const login_result = await this.auth_api.login(username, password)

        if (login_result.kind !== "success")
        {
            this.finish(run, login_result)
            return
        }

        const account_result = await this.auth_api.account(login_result.token)

        if (account_result.kind !== "success")
        {
            this.finish(run, account_result)
            return
        }

        this.finish(run, { kind: "success", token: login_result.token, account: account_result.account })
        return
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: LoginStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
