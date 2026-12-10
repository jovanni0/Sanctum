import type { ServerClient }          from "#lib/core/http/server-client.ts"
import      { InviteDetailsResponse } from "#lib/features/invite/invite-dtos.ts"
import      { InviteResponse }        from "#lib/features/invite/invite-dtos.ts"
import      { InviteCode}             from "#lib/features/authentication/invite-code.ts"
import      { ApiError }              from "#lib/core/http/api-error.ts"
import      { NetworkError }          from "#lib/core/http/api-error.ts"
import      { TimeoutError }          from "#lib/core/http/api-error.ts"



export type InviteDetailsOutcome =
    | { kind: "success", invites: InviteDetailsResponse[] }
    | { kind: "forbidden" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type InviteGenerateOutcome =
    | { kind: "success", invite: InviteResponse }
    | { kind: "forbidden" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type InviteRevokeOutcome =
    | { kind: "success", invite: InviteDetailsResponse.Revoked }
    | { kind: "invite-not-pending" }
    | { kind: "invite-not-found" }
    | { kind: "forbidden" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }

export type InviteRestoreOutcome =
    | { kind: "success", invite: InviteDetailsResponse.Pending }
    | { kind: "invite-not-pending" }
    | { kind: "invite-not-found" }
    | { kind: "forbidden" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



export class InviteApi
{
    private readonly server_client: ServerClient

    public readonly timeout_ms = 2_000



    /**
     *  InviteApi
     */
    public constructor(server_client: ServerClient)
    {
        this.server_client = server_client
    }


    /**
     *  Get a list of all invite details from the server.
     */
    public async getAllInvites(): Promise<InviteDetailsOutcome>
    {
        try
        {
            const invites = await this.server_client.json<InviteDetailsResponse[]>(
                "/invites",
                InviteDetailsResponse.isList,
                {
                    method:     "GET",
                    timeout_ms: this.timeout_ms,
                }
            )

            return { kind: "success", invites }
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "FORBIDDEN")
            {
                return { kind: "forbidden" }
            }

            return this.transportOutcome(error, "invites fetch failed")
        }
    }


    /**
     *  Create a new invite.
     */
    public async generateInvite(): Promise<InviteGenerateOutcome>
    {
        try
        {
            const invite = await this.server_client.json<InviteResponse>(
                "/invites",
                InviteResponse.is,
                {
                    method:     "POST",
                    timeout_ms: this.timeout_ms,
                }
            )

            return { kind: "success", invite }
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "FORBIDDEN")
            {
                return { kind: "forbidden" }
            }

            return this.transportOutcome(error, "invite creation failed")
        }
    }


    /**
     *  Revoke the code.
     */
    public async revokeInvite(code: InviteCode.Valid): Promise<InviteRevokeOutcome>
    {
        try
        {
            const invite = await this.server_client.json<InviteDetailsResponse.Revoked>(
                `/invites/${code.value}/revoke`,
                InviteDetailsResponse.isRevoked,
                {
                    method:     "POST",
                    timeout_ms: this.timeout_ms,
                }
            )

            return { kind: "success", invite }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "FORBIDDEN")          return { kind: "forbidden" }
                if (error.code === "INVITE_NOT_FOUND")   return { kind: "invite-not-found" }
                if (error.code === "INVITE_NOT_PENDING") return { kind: "invite-not-pending" }
            }

            return this.transportOutcome(error, "invite revoke failed")
        }
    }


    /**
     *  Restore revoked code.
     */
    public async restoreInvite(code: InviteCode.Valid): Promise<InviteRestoreOutcome>
    {
        try
        {
            const invite = await this.server_client.json<InviteDetailsResponse.Pending>(
                `/invites/${code.value}/revoke`,
                InviteDetailsResponse.isPending,
                {
                    method:     "DELETE",
                    timeout_ms: this.timeout_ms,
                }
            )

            return { kind: "success", invite }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "FORBIDDEN")          return { kind: "forbidden" }
                if (error.code === "INVITE_NOT_FOUND")   return { kind: "invite-not-found" }
                if (error.code === "INVITE_NOT_PENDING") return { kind: "invite-not-pending" }
            }

            return this.transportOutcome(error, "invite restore failed")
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
