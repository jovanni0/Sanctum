<script lang="ts">
    import type { PageProps }             from "./$types"
    import type { InviteDetailsResponse } from "#lib/features/invite/invite-dtos.ts"
    import      { Session }               from "#lib/core/session/session.ts"
    import      { Dates }                 from "#lib/core/dates.ts"
    import      AppPage                   from "#lib/components/app-page.svelte"
    import      Button                    from "@sanctum/ui/components/button.svelte"
    import      ListSection               from "@sanctum/ui/components/list-section.svelte"
    import      ListItem                  from "@sanctum/ui/components/list-item-2.svelte"
    import      UserRoundPlus             from "@sanctum/ui/icons/user-round-plus.svelte"
    import { load } from "../../../(onboarding)/signup/+page";
    import Topbar from "@sanctum/ui/components/topbar.svelte";


    let { data }: PageProps = $props()

    const invite_manager = $derived(data.invite_manager)
    const session        = $derived(Session.requireAuthenticated(data.session_manager.current))
    const snackbar_queue = $derived(data.snackbar_queue)
    const navigation     = $derived(data.navigation)

    let inspected_invite_code: string | null = $state(null)
    let is_creat_loading                     = $state(false)

    const has_invites      = $derived(invite_manager.invites.length > 0)
    const pending_invites  = $derived(invite_manager.invites.filter(invite => invite.status === "PENDING"))
    const historic_invites = $derived(invite_manager.invites.filter(invite => invite.status !== "PENDING"))


    /**
     *  Format the caption of a historic invite.
     */
    function historyCaption(invite: InviteDetailsResponse): string
    {
        switch (invite.status)
        {
            case "USED":    return `Used by @${invite.used_by.username} · ${Dates.toDmyFormat(invite.used_at)}`
            case "EXPIRED": return `Expired · ${Dates.toDmyFormat(invite.expires_at)}`
            case "REVOKED": return `Revoked · ${Dates.toDmyFormat(invite.revoked_at)}`
            case "PENDING": return ""
        }
    }


    /**
     *  Create a new invite.
     */
    async function create(): Promise<void>
    {
        const result = await invite_manager.create()

        switch (result.kind)
        {
            case "success":
                inspected_invite_code = result.invite.code
                void navigation.openOverlay({ overlay: "invite-details" });
                break

            case "no-internet": snackbar_queue.show("You're offline. Connect to a network to create an invite."); break
            case "forbidden":   snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`); break
            case "unreachable": snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":     snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":       snackbar_queue.show("Couldn't create an invite. Try again."); break
        }
    }


    /**
     *  Revoke an invite.
     */
    async function revoke(code: string): Promise<void>
    {
        const result = await invite_manager.revoke(code)

        switch (result)
        {
            case "success":            snackbar_queue.showAction("Invite revoked", "Undo", () => { void restore(code) }); break
            case "no-internet":        snackbar_queue.show("You're offline. Connect to a network to revoke the invite."); break
            case "invite-not-pending": snackbar_queue.show("This invite can't be revoked anymore. It was used or has expired."); break
            case "invite-not-found":   snackbar_queue.show("This invite no longer exists."); break
            case "forbidden":          snackbar_queue.show(`You're no longer an administrator on ${ session.server.name }.`); break
            case "unreachable":        snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":            snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break

            case "invalid":
            case "error":  snackbar_queue.show("Couldn't revoke the invite. Try again."); break
        }
    }


    /**
     *  Restore an invite.
     */
    async function restore(code: string): Promise<void>
    {
        const result = await invite_manager.restore(code)

        switch (result)
        {
            case "success":            snackbar_queue.show("Invite restored"); break
            case "no-internet":        snackbar_queue.show("You're offline. The invite stays revoked."); break
            case "invite-not-pending": snackbar_queue.show("This invite can't be restored. It has expired."); break
            case "invite-not-found":   snackbar_queue.show("This invite no longer exists."); break
            case "forbidden":          snackbar_queue.show(`You're no longer an administrator on ${ session.server.name }.`); break
            case "unreachable":        snackbar_queue.show(`Can't reach ${ session.server.name }. The invite stays revoked.`); break
            case "timeout":            snackbar_queue.show(`${ session.server.name } isn't responding. The invite may still be revoked.`); break

            case "invalid":
            case "error":  snackbar_queue.show("Couldn't restore the invite. It stays revoked."); break
        }
    }
</script>



<AppPage class = { has_invites ? "invites has_invites" : "invites" }>
    {#snippet header()}
        <Topbar
            title   = "Invites"
            onclick = { () => { void navigation.goBack("/settings") } }
        />
    {/snippet}

    {#if has_invites}
        {#if pending_invites.length > 0}
            <ListSection label = "Pending">
                {#each pending_invites as invite (invite.code)}
                    <ListItem
                        title   = { invite.code }
                        caption = "Expires in { Dates.timeUntil(invite.expires_at) }"
                        onclick = { () => { void revoke(invite.code) } }
                    />
                {/each}
            </ListSection>
        {/if}

        {#if historic_invites.length > 0}
            <ListSection label = "History">
                {#each historic_invites as invite (invite.code)}
                    <ListItem
                        title   = { invite.code }
                        caption = { historyCaption(invite) }
                    />
                {/each}
            </ListSection>
        {/if}
    {:else}
        <UserRoundPlus
            class = "add-user-icon"
            size  = { 64 }
        />
        <p class = "no-invites-caption">No pending invites.<br>Create one to let someone join { session.server.name }.</p>
    {/if}

    {#snippet footer()}
        <button-wrapper>
            <Button
                state   = { is_creat_loading ? "loading" : "default" }
                onclick = { create }
            >
                Create invite
            </Button>
        </button-wrapper>
    {/snippet}
</AppPage>



<style>
    :global(app-body.invites)
    {
        &:not(.has_invites)
        {
            align-items:     center;
            justify-content: center;
            text-align:      center;
        }

        &.has_invites
        {
            justify-content: start;
            gap:             var(--space-04);
        }

        & > :global(:first-child)
        {
            padding-top: 0;
        }
    }

    :global(svg.add-user-icon)
    {
        color:        var(--text-accent-default);
        stroke-width: 1;
    }

    button-wrapper
    {
        display:        flex;
        flex-direction: column;
        padding:        var(--space-04) var(--space-05) var(--space-06);
    }
</style>
