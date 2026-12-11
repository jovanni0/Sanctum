import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import type { UserApi }         from "#lib/features/user/user-api.ts"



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
    public async refresh(): Promise<"success" | "no-internet" | "forbidden" | "unreachable" | "timeout" | "error">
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
                return this.refresh()
            }

            this.users = result.users
        }

        return result.kind
    }
}
