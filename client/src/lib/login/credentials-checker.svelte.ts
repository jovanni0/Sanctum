import type { ServerInfo } from "#lib/session/session.ts";
import type { AuthApi    } from "#lib/auth/auth-api.ts";
import {LoginStatus} from "#lib/login/login-status.ts";
import type {AccountResponse} from "#lib/session/account-response.ts";



export type CredentialsCheck =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "success", token: string, account: AccountResponse }
    | { kind: "no-internet" }
    | { kind: "invalid-credentials" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class CredentialsChecker
{
    private readonly isOnline: () => boolean
    private readonly auth_api: AuthApi

    private run: number = 0

    public status: CredentialsCheck = $state({ kind: "idle" })



    public constructor(auth_api: AuthApi, isOnline: () => boolean)
    {
        this.isOnline    = isOnline
        this.auth_api    = auth_api
    }


    /**
     *  Logs in and fetches the account.
     */
    public async check(username: string, password: string): Promise<void>
    {
        const run = ++this.run
        this.status = { kind: "checking" }

        if (!this.isOnline())
        {
            return this.finish(run, { kind: "no-internet" })
        }

        const login_result = await this.auth_api.login(username, password)

        if (login_result.kind !== "success")
        {
            return this.finish(run, login_result)
        }

        const account_result = await this.auth_api.account(login_result.token)

        if (account_result.kind !== "success")
        {
            return this.finish(run, account_result)
        }

        return this.finish(run, { kind: "success", token: login_result.token, account: account_result.account })
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: CredentialsCheck): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
