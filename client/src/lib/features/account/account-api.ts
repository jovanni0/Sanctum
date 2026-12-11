import type {AccountDeleteRequest, PasswordUpdateAfterResetRequest} from "#lib/features/account/account-dtos.ts"
import type { DisplayNameUpdateRequest } from "#lib/features/account/account-dtos.ts"
import type { PasswordUpdateRequest}     from "#lib/features/account/account-dtos.ts"
import type { UsernameUpdateRequest }    from "#lib/features/account/account-dtos.ts"
import type { ServerClient}              from "#lib/core/http/server-client.ts"
import type { AccountOutcome }           from "#lib/features/authentication/authentication-api.ts"
import type { NewPassword}               from "#lib/features/authentication/new-password.ts"
import      { DisplayName}               from "#lib/features/authentication/display-name.ts"
import      { AccountResponse }          from "#lib/features/account/account-dtos.ts"
import      { PasswordUpdateResponse }   from "#lib/features/account/account-dtos.ts"
import      { ApiError }                 from "#lib/core/http/api-error.ts"
import      { NetworkError }             from "#lib/core/http/api-error.ts"
import      { TimeoutError }             from "#lib/core/http/api-error.ts"
import      { Username }                 from "#lib/features/authentication/username.ts"



export type UpdateDisplayNameOutcome =
    | { kind: "success", account: AccountResponse }
    | { kind: "display-name-invalid" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type UpdateUsernameOutcome =
    | { kind: "success", account: AccountResponse }
    | { kind: "username-invalid" }
    | { kind: "username-taken" }
    | { kind: "password-incorrect" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type PasswordUpdateOutcome =
    | { kind: "success", account: AccountResponse, token: string }
    | { kind: "password-incorrect" }
    | { kind: "password-invalid" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type AccountDeleteOutcome =
    | { kind: "success" }
    | { kind: "password-incorrect" }
    | { kind: "last-admin" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type AccountDemoteOutcome =
    | { kind: "success", account: AccountResponse }
    | { kind: "last-admin" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type PasswordUpdateAfterResetOutcome =
    | { kind: "success", account: AccountResponse, token: string }
    | { kind: "password-invalid" }
    | { kind: "password-change-not-required" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }




export class AccountApi
{
    private readonly server_client: ServerClient

    public readonly short_timeout_ms = 2_000
    public readonly long_timeout_ms  = 10_000



    /**
     *  AccountApi
     */
    public constructor(server_client: ServerClient)
    {
        this.server_client = server_client
    }



    public async account(): Promise<AccountOutcome>
    {
        try
        {
            const account = await this.server_client.json<AccountResponse>("/accounts/me", AccountResponse.is)

            return { kind: "success", account }
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "SUSPENDED")
            {
                return { kind: "account-suspended" }
            }

            return this.transportOutcome(error, "account fetch failed")
        }
    }


    /**
     *  Update the display name.
     */
    public async updateDisplayName(display_name: DisplayName.Valid): Promise<UpdateDisplayNameOutcome>
    {
        try
        {
            const response = await this.server_client.json<AccountResponse>(
                "/accounts/me/display-name",
                AccountResponse.is,
                {
                    method:     "PATCH",
                    body:       { display_name: display_name.value } satisfies DisplayNameUpdateRequest,
                    timeout_ms: this.short_timeout_ms
                }
            )

            return { kind: "success", account: response }
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "DISPLAY_NAME_INVALID")
            {
                return { kind: "display-name-invalid" }
            }

            return this.transportOutcome(error, "display name update failed")
        }
    }


    /**
     *  Update the username.
     */
    public async updateUsername(username: Username.Valid, password: string): Promise<UpdateUsernameOutcome>
    {
        try
        {
            const response = await this.server_client.json<AccountResponse>(
                "/accounts/me/username",
                AccountResponse.is,
                {
                    method:     "PUT",
                    body:       { new_username: username.value, current_password: password } satisfies UsernameUpdateRequest,
                    timeout_ms: this.long_timeout_ms
                }
            )

            return { kind: "success", account: response }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "USERNAME_INVALID")   return { kind: "username-invalid" }
                if (error.code === "USERNAME_TAKEN")     return { kind: "username-taken" }
                if (error.code === "PASSWORD_INCORRECT") return { kind: "password-incorrect" }
            }

            return this.transportOutcome(error, "username update failed")
        }
    }


    /**
     *  Update the password.
     */
    public async updatePassword(current_password: string, new_password: NewPassword.Valid): Promise<PasswordUpdateOutcome>
    {
        try
        {
            const response = await this.server_client.json<PasswordUpdateResponse>(
                "/accounts/me/password",
                PasswordUpdateResponse.is,
                {
                    method:     "PUT",
                    body:       { current_password, new_password: new_password.value } satisfies PasswordUpdateRequest,
                    timeout_ms: this.long_timeout_ms
                }
            )

            return { kind: "success", ...response }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "PASSWORD_INCORRECT") return { kind: "password-incorrect" }
                if (error.code === "PASSWORD_INVALID")   return { kind: "password-invalid" }
            }

            return this.transportOutcome(error, "password update failed")
        }
    }


    /**
     *  Update password after a reset.
     */
    public async updateResetPassword(new_password: NewPassword.Valid): Promise<PasswordUpdateAfterResetOutcome>
    {
        try
        {
            const response = await this.server_client.json<PasswordUpdateResponse>(
                "/accounts/me/password/complete-reset",
                PasswordUpdateResponse.is,
                {
                    method:     "POST",
                    body:       { new_password: new_password.value } satisfies PasswordUpdateAfterResetRequest,
                    timeout_ms: this.long_timeout_ms
                }
            )

            return { kind: "success", ...response }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "PASSWORD_INVALID")             return { kind: "password-invalid" }
                if (error.code === "PASSWORD_CHANGE_NOT_REQUIRED") return { kind: "password-change-not-required" }
            }

            return this.transportOutcome(error, "password update failed")
        }
    }


    /**
     *  Delete the account and it's data.
     */
    public async deleteAccount(current_password: string): Promise<AccountDeleteOutcome>
    {
        try
        {
            await this.server_client.none(
                "/accounts/me",
                {
                    method:     "DELETE",
                    body:       { current_password } satisfies AccountDeleteRequest,
                    timeout_ms: this.long_timeout_ms
                }
            )

            return { kind: "success" }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "PASSWORD_INCORRECT") return { kind: "password-incorrect" }
                if (error.code === "LAST_ADMIN")         return { kind: "last-admin" }
            }

            return this.transportOutcome(error, "account deletion failed")
        }
    }


    /**
     *  Demote account to USER.
     */
    public async demoteAccount(): Promise<AccountDemoteOutcome>
    {
        try
        {
            const response = await this.server_client.json<AccountResponse>(
                "/accounts/me/demote",
                AccountResponse.is,
                {
                    method:     "POST",
                    timeout_ms: this.short_timeout_ms
                }
            )

            return { kind: "success", account: response }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "LAST_ADMIN") return { kind: "last-admin" }
            }

            return this.transportOutcome(error, "account demotion failed")
        }
    }


    /**
     *  The failures every request shares: the server couldn't be reached, didn't answer, or something unexpected.
     */
    private transportOutcome(error: unknown, context: string): { kind: "unreachable" } | { kind: "timeout" } | { kind: "error" }
    {
        if (error instanceof NetworkError) return { kind: "unreachable" }
        if (error instanceof TimeoutError) return { kind: "timeout" }

        console.error(context, error)
        return { kind: "error" }
    }
}
