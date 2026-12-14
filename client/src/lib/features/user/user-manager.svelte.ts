import type { AccountResponse }      from "#lib/features/account/account-dtos.ts"
import type { AccountRole }          from "#lib/features/account/account-dtos.ts"
import type { AccountStatus }        from "#lib/features/account/account-dtos.ts"
import type {DeleteAccountOutcome, GetOneOutcome, PasswordResetOutcome} from "#lib/features/user/user-api.ts"
import type { RoleChangeOutcome }    from "#lib/features/user/user-api.ts"
import type { SignOutOutcome }       from "#lib/features/user/user-api.ts"
import type { StatusChangeOutcome }  from "#lib/features/user/user-api.ts"
import type { UserApi }              from "#lib/features/user/user-api.ts"



export type RefreshOneResult = GetOneOutcome | { kind: "no-internet" }


export class UserManager
{
    private readonly isOnline: () => boolean
    private readonly user_api: UserApi

    private run       = 1
    private mutations = 1

    public users: AccountResponse[] = $state([])


    /**
     *  UserManager
     */
    public constructor(user_api: UserApi, isOnline: () => boolean)
    {
        this.isOnline = isOnline
        this.user_api = user_api
    }



    /**
     *  Refresh the users list.
     */
    public async refreshAll(): Promise<"success" | "no-internet" | "forbidden" | "unreachable" | "timeout" | "error">
    {
        const run       = ++this.run
        const mutations = this.mutations

        if (!this.isOnline())
        {
            return "no-internet"
        }

        const result = await this.user_api.getAllUsers()

        if (result.kind === "success" && this.run === run)
        {
            if (this.mutations !== mutations)
            {
                return this.refreshAll()
            }

            this.users = result.users
        }

        return result.kind
    }


    /**
     *  Refresh one record.
     */
    public async refreshOne(id: string): Promise<RefreshOneResult>
    {
        if (!this.isOnline())
        {
            return { kind: "no-internet" }
        }

        const result = await this.user_api.getUser(id)

        if (result.kind === "success")
        {
            this.updateRecord(result.user)
            this.mutations++
        }

        return result
    }


    /**
     *  Change the target user's role.
     */
    public async changeRole(id: string, new_role: AccountRole, password: string | null): Promise<RoleChangeOutcome["kind"] | "no-internet">
    {
        if (!this.isOnline())
        {
            return "no-internet"
        }

        const result = await this.user_api.changeRole(id, new_role, password)

        if (result.kind === "success")
        {
            this.updateRecord(result.user)
            this.mutations++
        }

        return result.kind
    }


    /**
     *  Sign out the user across all devices.
     */
    public async signOut(id: string): Promise<SignOutOutcome["kind"] | "no-internet">
    {
        if (!this.isOnline())
        {
            return "no-internet"
        }

        const result = await this.user_api.signOut(id)

        return result.kind
    }


    /**
     *  Change the target user's status.
     */
    public async changeStatus(id: string, new_status: AccountStatus): Promise<StatusChangeOutcome["kind"] | "no-internet">
    {
        if (!this.isOnline())
        {
            return "no-internet"
        }

        const result = await this.user_api.changeStatus(id, new_status)

        if (result.kind === "success")
        {
            this.updateRecord(result.user)
            this.mutations++
        }

        return result.kind
    }


    /**
     *  Reset the password of the account.
     */
    public async resetPassword(id: string): Promise<PasswordResetOutcome | { kind: "no-internet" }>
    {
        if (!this.isOnline())
        {
            return { kind: "no-internet" }
        }

        return await this.user_api.resetPassword(id)
    }


    /**
     *  Delete all user data on the server.
     */
    public async deleteUser(id: string, password: string): Promise<DeleteAccountOutcome | "no-internet">
    {
        if (!this.isOnline())
        {
            return "no-internet"
        }

        const result = await this.user_api.deleteAccount(id, password)

        if (result === "success")
        {
            this.removeRecord(id)
        }

        return result
    }


    /**
     *  Update the record data.
     */
    private updateRecord(user: AccountResponse): void
    {
        this.users = [...this.users.filter(user => user.id !== user.id), user]
    }

    private removeRecord(id: string)
    {
        this.users = this.users.filter(user => user.id !== user.id)
    }
}
