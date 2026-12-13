import { Guard } from "#lib/core/guards.ts"



const ACCOUNT_ROLES = ["USER", "ADMIN"] as const
export type AccountRole = typeof ACCOUNT_ROLES[number]

export const AccountRole =
{
    is: Guard.values(ACCOUNT_ROLES),


    /**
     *  Format the role for display.
     */
    forDisplay(role: AccountRole): string
    {
        switch (role)
        {
            case "ADMIN": return "Admin"
            case "USER":  return "User"
        }
    }
}


const ACCOUNT_STATUS = ["ACTIVE", "SUSPENDED"] as const
export type AccountStatus = typeof ACCOUNT_STATUS[number]


export const AccountStatus =
{
    is: Guard.values(ACCOUNT_STATUS),


    /**
     *  Format the role for display.
     */
    forDisplay(status: AccountStatus): string
    {
        switch(status)
        {
            case "ACTIVE":    return "Active"
            case "SUSPENDED": return "Suspended"
        }
    }
}


export interface AccountResponse
{
    id:                   string
    username:             string
    display_name:         string
    role:                 AccountRole
    password_changed_at:  string
    created_at:           string
    status:               AccountStatus
    must_change_password: boolean
}

export const AccountResponse =
{
    is: Guard.object<AccountResponse>({
        id:                   Guard.string,
        username:             Guard.string,
        display_name:         Guard.string,
        role:                 AccountRole.is,
        password_changed_at:  Guard.string,
        created_at:           Guard.string,
        status:               AccountStatus.is,
        must_change_password: Guard.boolean,
    }),


    isList: (value: unknown): value is AccountResponse[] =>
        Guard.arrayOf(AccountResponse.is)(value),
}


export interface DisplayNameUpdateRequest
{
    display_name: string
}


export interface UsernameUpdateRequest
{
    new_username:     string
    current_password: string
}


export interface PasswordUpdateRequest
{
    current_password: string
    new_password:     string
}


export interface PasswordUpdateResponse
{
    token:   string
    account: AccountResponse
}

export const PasswordUpdateResponse =
{
    is: Guard.object<PasswordUpdateResponse>({
        token:   Guard.string,
        account: AccountResponse.is
    })
}


export interface AccountDeleteRequest
{
    current_password: string
}


export interface PasswordUpdateAfterResetRequest
{
    new_password: string
}

export const PasswordUpdateAfterResetRequest =
{
    is: Guard.object<PasswordUpdateAfterResetRequest>({
        new_password: Guard.string,
    })
}
