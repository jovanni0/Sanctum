<script lang="ts">
    import type { PageProps }             from "./$types"
    import type {InviteDetailsResponse, InviteResponse} from "#lib/features/invite/invite-dtos.ts"
    import      { Session }               from "#lib/core/session/session.ts"
    import      { Dates }                 from "#lib/core/dates.ts"
    import      AppPage                   from "#lib/components/app-page.svelte"
    import      Button                    from "@sanctum/ui/components/button.svelte"
    import      ListSection               from "@sanctum/ui/components/list-section.svelte"
    import      ListItem                  from "@sanctum/ui/components/list-item-2.svelte"
    import      UserRoundPlus             from "@sanctum/ui/icons/user-round-plus.svelte"
    import { load } from "../../../(onboarding)/signup/+page";
    import Topbar from "@sanctum/ui/components/topbar.svelte";
    import Sheet from "@sanctum/ui/components/sheet.svelte"
    import {page} from "$app/state";
    import IconButton from "@sanctum/ui/components/icon-button.svelte"
    import Copy from "@sanctum/ui/icons/copy.svelte"
    import {Share} from "@capacitor/share";
    import {Clipboard} from "@capacitor/clipboard";


    let { data }: PageProps = $props()

    const invite_manager = $derived(data.invite_manager)
    const session        = $derived(Session.requireAuthenticated(data.session_manager.current))
    const snackbar_queue = $derived(data.snackbar_queue)
    const navigation     = $derived(data.navigation)

    let selected_invite: InviteResponse | null = $state(null)
    let is_creat_loading                     = $state(false)

    const has_invites      = $derived(invite_manager.invites.length > 0)
    const pending_invites  = $derived(invite_manager.invites.filter(invite => invite.status === "PENDING"))
    const historic_invites = $derived(invite_manager.invites.filter(invite => invite.status !== "PENDING"))
    const is_details_open  = $derived(page.state.overlay === "sheet")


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
            case "success":     void openInvite(result.invite); break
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
    async function revokeInvite(code: string): Promise<void>
    {
        const result = await invite_manager.revoke(code)

        switch (result)
        {
            case "success":
            {
                void closeInvite()
                snackbar_queue.showAction("Invite revoked", "Undo", () => { void restoreInvite(code) })

                break
            }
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
    async function restoreInvite(code: string): Promise<void>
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

    async function openInvite(invite: InviteResponse)
    {
        selected_invite = invite

        if (!navigation.isOverlayOpen())
        {
            void navigation.openOverlay({ overlay: "sheet" })
        }
    }

    async function closeInvite()
    {
        selected_invite = null
        navigation.closeOverlay()
    }

    async function shareInvite(code: string): Promise<void>
    {
        const { value: can_share } = await Share.canShare()

        if (!can_share)
        {
            await Clipboard.write({ string: code })
            void closeInvite()
            snackbar_queue.show("Invite code copied.")
            return
        }

        try
        {
            await Share.share({
                title:       "Join my Sanctum server",
                text:        `Use the invite code ${ code } to create an account on ${ session.server.name }.`,
                dialogTitle: "Share invite",
            })
        }
        catch
        {
            // the user closed the share sheet without choosing an app: not an error
        }
    }

    async function copyInviteCode(code: string): Promise<void>
    {
        await Clipboard.write({ string: code })
        snackbar_queue.show("Invite code copied.")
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
                        onclick = { () => openInvite(invite) }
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

<Sheet
    open    = { is_details_open }
    label   = "Invite details"
    onclose = { () => { navigation.closeOverlay() } }
>
    {#if selected_invite !== null}
        {@const invite = selected_invite}
        <sheet-content>
            <code-wrapper>
                <p class = "code">{ invite.code }</p>
                <IconButton
                    emphasis = "plain"
                    class    = "copy"
                    onclick  = { () => copyInviteCode(invite.code) }
                >
                    <Copy />
                </IconButton>
            </code-wrapper>

            <p class = "explanation">Anyone with this code can create one account on { session.server.name } until { Dates.toDmyFormat(invite.expires_at) }.</p>

            <buttons-wrapper>
                <Button
                    emphasis = "brand"
                    onclick  = { () => revokeInvite(invite.code) }
                >
                    Revoke
                </Button>

                <Button onclick = { () => shareInvite(invite.code) }>
                    Share
                </Button>
            </buttons-wrapper>
        </sheet-content>
    {/if}
</Sheet>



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

    sheet-content
    {
        display: flex;
        flex-direction: column;
        gap: var(--space-08);

        code-wrapper
        {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            grid-template-areas: "empty code copy";
            align-items: center;

            p.code
            {
                font: var(--typography-heading-sm);
                grid-area: code;
            }

            :global(button.copy)
            {
                grid-area: copy;
            }
        }

        p.explanation
        {
            text-align: center;
            margin-top: -16px;
        }

        buttons-wrapper
        {
            display: flex;
            flex-direction: row;
            gap: var(--space-01);

            :global(button)
            {
                flex: 1;
            }
        }
    }
</style>
