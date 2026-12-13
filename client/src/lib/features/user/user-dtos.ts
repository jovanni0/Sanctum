import type { AccountRole }   from "#lib/features/account/account-dtos.ts"
import type { AccountStatus } from "#lib/features/account/account-dtos.ts"
import      { Guard }         from "#lib/core/guards.ts"



export interface AccountRoleRequest
{
    new_role: AccountRole
    password: string | null
}


export interface AccountStatusRequest
{
    new_status: AccountStatus
}


export interface PasswordResetResponse
{
    temporary_password: string
    expires_at:         string
}

export const PasswordResetResponse =
{
    is: Guard.object<PasswordResetResponse>({
        temporary_password: Guard.string,
        expires_at:         Guard.string,
    })
}
