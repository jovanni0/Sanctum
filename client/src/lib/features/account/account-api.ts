import {DisplayName} from "#lib/features/authentication/display-name.ts";
import {
    AccountResponse,
    type DisplayNameUpdateRequest,
    type UsernameUpdateRequest
} from "#lib/features/account/account-dtos.ts";
import {ApiError, NetworkError, TimeoutError} from "#lib/core/http/api-error.ts";
import type {ServerClient} from "#lib/core/http/server-client.ts";
import {Username} from "#lib/features/authentication/username.ts";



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
