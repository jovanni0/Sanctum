import type { InviteApi }             from "#lib/features/invite/invite-api.ts"
import type { InviteGenerateOutcome } from "#lib/features/invite/invite-api.ts"
import type { InviteRestoreOutcome }  from "#lib/features/invite/invite-api.ts"
import type { InviteRevokeOutcome }   from "#lib/features/invite/invite-api.ts"
import type { InviteDetailsResponse } from "#lib/features/invite/invite-dtos.ts"
import      { InviteCode }            from "#lib/features/authentication/invite-code.ts"



export class InviteManager
{
    private readonly isOnline:    () => boolean
    private readonly invite_api: InviteApi

    private run       = 1
    private mutations = 1

    public invites: InviteDetailsResponse[] = $state([])



    /**
     *  InviteManager
     */
    public constructor(invite_api: InviteApi, isOnline: () => boolean)
    {
        this.isOnline   = isOnline
        this.invite_api = invite_api
    }


    /**
     *  Refresh the invite list.
     */
    public async refresh(): Promise<"success" | "no-internet" | "forbidden" | "unreachable" | "timeout" | "error">
    {
        const run       = ++this.run
        const mutations = this.mutations

        if (!this.isOnline())
        {
            return "no-internet"
        }

        const result = await this.invite_api.getAllInvites()

        if (result.kind === "success" && this.run === run)
        {
            if (this.mutations !== mutations)
            {
                return this.refresh()
            }

            this.invites = result.invites
        }

        return result.kind
    }


    /**
     *  Creates a new invite.
     */
    public async create(): Promise<InviteGenerateOutcome | { kind: "no-internet" }>
    {
        if (!this.isOnline())
        {
            return { kind: "no-internet" }
        }

        const result = await this.invite_api.generateInvite()

        if (result.kind === "success")
        {
            const pending: InviteDetailsResponse.Pending = { status: "PENDING", ...result.invite }
            this.invites = [pending, ...this.invites]
        }

        return result
    }


    /**
     *  Revoke the invite.
     */
    public async revoke(code: string): Promise<InviteRevokeOutcome["kind"] | "invalid" | "no-internet">
    {
        if (!this.isOnline())
        {
            return "no-internet"
        }

        const invite = InviteCode.parse(code)

        if (invite.kind === "invalid")
        {
            return "invalid"
        }

        const result = await this.invite_api.revokeInvite(invite)

        if (result.kind === "success")
        {
            this.replace(result.invite)
        }

        if (result.kind === "invite-not-pending" || result.kind === "invite-not-found")
        {
            void this.refresh()
        }

        return result.kind
    }


    /**
     *  Restore revoked invite.
     */
    public async restore(code: string): Promise<InviteRestoreOutcome["kind"] | "invalid" | "no-internet">
    {
        if (!this.isOnline())
        {
            return "no-internet"
        }

        const invite = InviteCode.parse(code)

        if (invite.kind === "invalid")
        {
            return "invalid"
        }

        const result = await this.invite_api.restoreInvite(invite)

        if (result.kind === "success")
        {
            this.replace(result.invite)
        }

        if (result.kind === "invite-not-pending" || result.kind === "invite-not-found")
        {
            void this.refresh()
        }

        return result.kind
    }


    /**
     *  Replace an invite from the list.
     */
    private replace(updated: InviteDetailsResponse): void
    {
        this.invites = this.invites.map(invite => invite.code === updated.code ? updated : invite)
    }
}
