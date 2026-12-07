import {DisplayName} from "#lib/features/authentication/display-name.ts";
import {AccountResponse, type DisplayNameUpdateRequest} from "#lib/features/account/account-dtos.ts";
import {ApiError, NetworkError, TimeoutError} from "#lib/core/http/api-error.ts";
import type {ServerClient} from "#lib/core/http/server-client.ts";



export type UpdateDisplayNameOutcome =
    | { kind: "success", account: AccountResponse }
    | { kind: "display-name-invalid" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class AccountApi
{
    private readonly server_client: ServerClient

    public readonly timeout_ms = 2_000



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
                    timeout_ms: this.timeout_ms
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
