import type { ServerClient }          from "#lib/core/http/server-client.ts"
import type { AccountDeleteRequest }  from "#lib/features/account/account-dtos.ts"
import type { AccountRole }           from "#lib/features/account/account-dtos.ts"
import type { AccountStatus }         from "#lib/features/account/account-dtos.ts"
import type { AccountRoleRequest }    from "#lib/features/user/user-dtos.ts"
import type { AccountStatusRequest}   from "#lib/features/user/user-dtos.ts"
import      { PasswordResetResponse } from "#lib/features/user/user-dtos.ts"
import      { AccountResponse }       from "#lib/features/account/account-dtos.ts"
import      { ApiError }              from "#lib/core/http/api-error.ts"
import      { ErrorCode }             from "#lib/core/http/api-error.ts"
import      { Api }                   from "#lib/core/http/api.ts"



export type GetAllOutcome =
    | { kind: "success", users: AccountResponse[] }
    | { kind: "forbidden" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type GetOneOutcome =
    | { kind: "success", user: AccountResponse }
    | { kind: "not-found" }
    | { kind: "forbidden" }
    | { kind: "self-action" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type RoleChangeOutcome =
    | { kind: "success", user: AccountResponse }
    | { kind: "forbidden" }
    | { kind: "self-action" }
    | { kind: "password-required" }
    | { kind: "password-incorrect" }
    | { kind: "account-not-found" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type SignOutOutcome =
    | { kind: "success" }
    | { kind: "forbidden" }
    | { kind: "self-action" }
    | { kind: "account-not-found" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type StatusChangeOutcome =
    | { kind: "success", user: AccountResponse }
    | { kind: "forbidden" }
    | { kind: "self-action" }
    | { kind: "account-not-found" }
    | { kind: "last-admin" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type PasswordResetOutcome =
    | { kind: "success", temporary_password: string, expires_at: string }
    | { kind: "forbidden" }
    | { kind: "self-action" }
    | { kind: "account-not-found" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type DeleteAccountOutcome =
    | "success"
    | "forbidden"
    | "self-action"
    | "password-invalid"
    | "account-not-found"
    | "unreachable"
    | "timeout"
    | "error"



export class UserApi
{
    private readonly server_client: ServerClient

    public readonly short_timeout_ms = 2_000
    public readonly long_timeout_ms = 10_000



    /**
     *  UserApi
     */
    public constructor(server_client: ServerClient)
    {
        this.server_client = server_client
    }


    /**
     *  Get a list of all users on the server.
     */
    public async getAllUsers(): Promise<GetAllOutcome>
    {
        try
        {
            const users = await this.server_client.json<AccountResponse[]>(
                "/accounts",
                AccountResponse.isList,
                {
                    method:     "GET",
                    timeout_ms: this.short_timeout_ms,
                }
            )

            return { kind: "success", users }
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))
            {
                return { kind: "forbidden" }
            }

            return Api.transportOutcome(error, "accounts fetch failed")
        }
    }


    /**
     *  Get details about a user.
     */
    public async getUser(id: string): Promise<GetOneOutcome>
    {
        try
        {
            const user = await this.server_client.json<AccountResponse>(
                `/accounts/${id}`,
                AccountResponse.is,
                {
                    method:     "GET",
                    timeout_ms: this.short_timeout_ms,
                }
            )

            return { kind: "success", user }
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))         return { kind: "forbidden" }
            if (this.isErrorKind(error, "SELF_ACTION"))       return { kind: "self-action" }
            if (this.isErrorKind(error, "ACCOUNT_NOT_FOUND")) return { kind: "not-found" }

            return Api.transportOutcome(error, "account fetch failed")
        }
    }


    /**
     *  Changes the role of the target user.
     */
    public async changeRole(id: string, new_role: AccountRole, password: string | null): Promise<RoleChangeOutcome>
    {
        try
        {
            const user = await this.server_client.json<AccountResponse>(
                `/accounts/${id}/role`,
                AccountResponse.is,
                {
                    method:     "PUT",
                    timeout_ms: this.long_timeout_ms,
                    body:       { new_role, password } satisfies AccountRoleRequest
                }
            )

            return { kind: "success", user }
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))          return { kind: "forbidden" }
            if (this.isErrorKind(error, "SELF_ACTION"))        return { kind: "self-action" }
            if (this.isErrorKind(error, "PASSWORD_REQUIRED"))  return { kind: "password-required" }
            if (this.isErrorKind(error, "PASSWORD_INCORRECT")) return { kind: "password-incorrect" }
            if (this.isErrorKind(error, "ACCOUNT_NOT_FOUND"))  return { kind: "account-not-found" }

            return Api.transportOutcome(error, "role change failed")
        }
    }


    /**
     *  Sign out the user across all devices.
     */
    public async signOut(id: string): Promise<SignOutOutcome>
    {
        try
        {
            await this.server_client.none(
                `/accounts/${id}/sign-out`,
                {
                    method:     "POST",
                    timeout_ms: this.short_timeout_ms,
                }
            )

            return { kind: "success" }
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))         return { kind: "forbidden" }
            if (this.isErrorKind(error, "SELF_ACTION"))       return { kind: "self-action" }
            if (this.isErrorKind(error, "ACCOUNT_NOT_FOUND")) return { kind: "account-not-found" }

            return Api.transportOutcome(error, "user sign out failed")
        }
    }


    /**
     *  Change the user's status.
     */
    public async changeStatus(id: string, new_status: AccountStatus): Promise<StatusChangeOutcome>
    {
        try
        {
            const user = await this.server_client.json<AccountResponse>(
                `/accounts/${id}/status`,
                AccountResponse.is,
                {
                    method:     "PUT",
                    timeout_ms: this.long_timeout_ms,
                    body:       { new_status } satisfies AccountStatusRequest
                }
            )

            return { kind: "success", user }
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))         return { kind: "forbidden" }
            if (this.isErrorKind(error, "SELF_ACTION"))       return { kind: "self-action" }
            if (this.isErrorKind(error, "ACCOUNT_NOT_FOUND")) return { kind: "account-not-found" }
            if (this.isErrorKind(error, "LAST_ADMIN"))        return { kind: "last-admin" }

            return Api.transportOutcome(error, "user sign out failed")
        }
    }


    /**
     *  Resets the password of the account.
     */
    public async resetPassword(id: string): Promise<PasswordResetOutcome>
    {
        try
        {
            const response = await this.server_client.json<PasswordResetResponse>(
                `/accounts/${id}/reset-password`,
                PasswordResetResponse.is,
                {
                    method:     "POST",
                    timeout_ms: this.short_timeout_ms,
                }
            )

            return { kind: "success", temporary_password: response.temporary_password, expires_at: response.expires_at }
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))         return { kind: "forbidden" }
            if (this.isErrorKind(error, "SELF_ACTION"))       return { kind: "self-action" }
            if (this.isErrorKind(error, "ACCOUNT_NOT_FOUND")) return { kind: "account-not-found" }

            return Api.transportOutcome(error, "user sign out failed")
        }
    }


    /**
     *  Delete an account.
     */
    public async deleteAccount(id: string, password: string): Promise<DeleteAccountOutcome>
    {
        try
        {
            await this.server_client.none(
                `/accounts/${id}`,
                {
                    method:     "DELETE",
                    timeout_ms: this.short_timeout_ms,
                    body:       { current_password: password } satisfies AccountDeleteRequest
                }
            )

            return "success"
        }
        catch (error)
        {
            if (this.isErrorKind(error, "FORBIDDEN"))          return "forbidden"
            if (this.isErrorKind(error, "SELF_ACTION"))        return "self-action"
            if (this.isErrorKind(error, "ACCOUNT_NOT_FOUND"))  return "account-not-found"
            if (this.isErrorKind(error, "PASSWORD_INCORRECT")) return "password-invalid"

            return Api.transportOutcome(error, "user deletion out failed").kind
        }
    }


    /**
     *  Checks if the error is an ApiError FORBIDDEN.
     */
    private isErrorKind(error: unknown, error_code: ErrorCode): boolean
    {
        return error instanceof ApiError && error.code === error_code
    }
}
