import type {AccountRole, AccountStatus} from "#lib/features/account/account-dtos.ts"



export interface AccountRoleRequest
{
    new_role: AccountRole
    password: string | null
}


export interface AccountStatusRequest
{
    new_status: AccountStatus
}
