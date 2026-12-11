import type {ServerClient} from "#lib/core/http/server-client.ts";
import { AccountResponse } from "#lib/features/account/account-dtos.ts";
import { ApiError } from "#lib/core/http/api-error.ts";
import {Api} from "#lib/core/http/api.ts";



export type GetUsersOutcome =
    | { kind: "success", users: AccountResponse[] }
    | { kind: "forbidden" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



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
    public async getAllUsers(): Promise<GetUsersOutcome>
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
            if (this.isForbidden(error))
            {
                return { kind: "forbidden" }
            }

            return Api.transportOutcome(error, "account fetch failed")
        }
    }


    /**
     *  Checks if the error is an ApiError FORBIDDEN.
     */
    private isForbidden(error: unknown): boolean
    {
        return error instanceof ApiError && error.code === "FORBIDDEN"
    }
}
