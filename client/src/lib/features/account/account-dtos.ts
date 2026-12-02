import { Guard } from "#lib/core/guards.ts"



const ACCOUNT_ROLES = ["USER", "ADMIN"] as const
export type AccountRole = typeof ACCOUNT_ROLES[number]

export const AccountRole =
{
    is: Guard.values(ACCOUNT_ROLES)
}



export interface AccountResponse
{
    id:         string,
    username:   string,
    role:       AccountRole,
    created_at: string
}

export const AccountResponse =
{
    is: Guard.object<AccountResponse>({
        id:         Guard.string,
        username:   Guard.string,
        role:       AccountRole.is,
        created_at: Guard.string
    })
}
