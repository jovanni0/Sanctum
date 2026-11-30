import type { AuthApi    } from "#lib/auth/auth-api.ts";
import type {AccountResponse} from "#lib/session/account-response.ts";
import {Username, type UsernameError} from "#lib/signup/username.ts";
import {type InvalidInviteReason, InviteCode} from "#lib/signup/invite-code.ts";
import {NewPassword, type NewPasswordError} from "#lib/signup/new-password.ts";



export type CredentialsCheck =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "success", token: string, account: AccountResponse }
    | { kind: "no-internet" }
    | { kind: "invalid-credentials", invite_error: InvalidInviteReason | "none", username_error: UsernameError | "none", password_error: NewPasswordError | "none" }
    | { kind: "invite-invalid" }
    | { kind: "username-invalid" }
    | { kind: "password-invalid" }
    | { kind: "username-taken" }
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
    public async check(invite: string, username: string, password: string): Promise<void>
    {
        const run = ++this.run
        this.status = { kind: "checking" }

        const invite_proper = InviteCode.check(invite)
        const username_proper = Username.check(username)
        const password_proper = NewPassword.check(password)

        if (invite_proper.kind === "invalid" || username_proper.kind === "invalid" || password_proper.kind === "invalid")
        {
            const new_state: CredentialsCheck = { kind: "invalid-credentials", invite_error: "none", username_error: "none", password_error: "none" }

            if (invite_proper.kind === "invalid")   new_state.invite_error = invite_proper.reason
            if (username_proper.kind === "invalid") new_state.username_error = username_proper.reason
            if (password_proper.kind === "invalid") new_state.password_error = password_proper.reason

            this.status = new_state

            return
        }

        if (!this.isOnline())
        {
            return this.finish(run, { kind: "no-internet" })
        }

        const signup_result = await this.auth_api.signup(invite_proper, username_proper, password_proper)

        if (signup_result.kind !== "success")
        {
            return this.finish(run, signup_result)
        }

        const account_result = await this.auth_api.account(signup_result.token)

        if (account_result.kind !== "success")
        {
            return this.finish(run, account_result)
        }

        return this.finish(run, { kind: "success", token: signup_result.token, account: account_result.account })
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
