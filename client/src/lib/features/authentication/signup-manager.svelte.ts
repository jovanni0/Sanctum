import type { AuthenticationApi } from "#lib/features/authentication/authentication-api.ts"
import type { AccountResponse }   from "#lib/features/account/account-dtos.ts"
import      { Username }          from "#lib/features/authentication/username.ts"
import      { DisplayName }       from "#lib/features/authentication/display-name.ts"
import      { InviteCode }        from "#lib/features/authentication/invite-code.ts"
import      { NewPassword }       from "#lib/features/authentication/new-password.ts"



export type SignupStatus =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "success", token: string, account: AccountResponse }
    | { kind: "no-internet" }
    | {
        kind:               "invalid-credentials",
        invite_error:       InviteCode.ErrorReason  | "none",
        username_error:     Username.ErrorReason    | "none",
        display_name_error: DisplayName.ErrorReason | "none",
        password_error:     NewPassword.ErrorReason | "none"
    }
    | { kind: "invite-invalid" }
    | { kind: "username-invalid" }
    | { kind: "display-name-invalid" }
    | { kind: "password-invalid" }
    | { kind: "username-taken" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



/**
 *  Logic for the `/signup` page.
 */
export class SignupManager
{
    private readonly isOnline: () => boolean
    private readonly auth_api: AuthenticationApi

    private run = 0

    public status: SignupStatus = $state({ kind: "idle" })



    /**
     *  SignupManager
     */
    public constructor(auth_api: AuthenticationApi, isOnline: () => boolean)
    {
        this.isOnline    = isOnline
        this.auth_api    = auth_api
    }


    /**
     *  Logs in and fetches the account.
     */
    public async check(invite: string, username: string, display_name: string, password: string): Promise<void>
    {
        const run   = ++this.run
        this.status = { kind: "checking" }

        const invite_proper       = InviteCode.parse(invite)
        const username_proper     = Username.parse(username)
        const display_name_proper = DisplayName.parse(display_name)
        const password_proper     = NewPassword.parse(password)

        if (invite_proper.kind === "invalid"
            || username_proper.kind === "invalid"
            || display_name_proper.kind === "invalid"
            || password_proper.kind === "invalid")
        {
            const new_state: SignupStatus = {
                kind:               "invalid-credentials",
                invite_error:       "none",
                username_error:     "none",
                display_name_error: "none",
                password_error:     "none"
            }

            if (invite_proper.kind === "invalid")       new_state.invite_error       = invite_proper.reason
            if (username_proper.kind === "invalid")     new_state.username_error     = username_proper.reason
            if (display_name_proper.kind === "invalid") new_state.display_name_error = display_name_proper.reason
            if (password_proper.kind === "invalid")     new_state.password_error     = password_proper.reason

            this.finish(run, new_state)
            return
        }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "no-internet" })
            return
        }

        const signup_result = await this.auth_api.signup(invite_proper, username_proper, display_name_proper, password_proper)

        if (signup_result.kind !== "success")
        {
            this.finish(run, signup_result)
            return
        }

        const account_result = await this.auth_api.account(signup_result.token)

        /**
         *  Should not be possible
         */
        if (account_result.kind === "account-suspended")
        {
            throw Error("account was just created but is already suspended")
        }

        if (account_result.kind !== "success")
        {
            this.finish(run, account_result)
            return
        }

        this.finish(run, { kind: "success", token: signup_result.token, account: account_result.account })
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: SignupStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
