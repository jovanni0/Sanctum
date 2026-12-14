<script lang="ts">
    import type { PageProps }     from "./$types"
    import      { onMount }       from "svelte"
    import      { AccountRole }   from "#lib/features/account/account-dtos.ts"
    import      { AccountStatus } from "#lib/features/account/account-dtos.ts"
    import      { Dates }         from "#lib/core/dates.ts"
    import      { Session }       from "#lib/core/session/session.ts"
    import      { page }          from "$app/state"
    import      { Clipboard }     from "@capacitor/clipboard"
    import      { Share }         from "@capacitor/share"
    import      AppPage           from "#lib/components/app-page.svelte"
    import      AccountSummary    from "@sanctum/ui/components/account-summary.svelte"
    import      ListSection       from "@sanctum/ui/components/list-section.svelte"
    import      ListItem          from "@sanctum/ui/components/list-item-2.svelte"
    import      Topbar            from "@sanctum/ui/components/topbar.svelte"
    import      Dialog            from "@sanctum/ui/components/dialog.svelte"
    import      IconButton        from "@sanctum/ui/components/icon-button.svelte"
    import      Copy              from "@sanctum/ui/icons/copy.svelte"


    interface TemporaryPassword
    {
        password:   string
        expires_at: string
    }


    let { data }: PageProps = $props()

    const user_id        = $derived(data.user_id)
    const initial_user   = $derived(data.initial_user)
    const user_manager   = $derived(data.user_manager)
    const navigation     = $derived(data.navigation)
    const snackbar_queue = $derived(data.snackbar_queue)
    const session        = $derived(Session.requireAuthenticated(data.session_manager.current))

    const user = $derived(user_manager.users.find(user => user.id === user_id) ?? initial_user)

    const is_demote_open   = $derived(page.state.overlay === "demote")
    const is_reset_pw_open = $derived(page.state.overlay === "reset-password")
    const is_sign_out_open = $derived(page.state.overlay === "sign-out")
    const is_disable_open  = $derived(page.state.overlay === "disable")
    const is_enable_open   = $derived(page.state.overlay === "enable")

    let password_reset_result: TemporaryPassword | null = $state(null)


    /**
     *  Demotes the current user.
     */
    async function demote(): Promise<void>
    {
        navigation.closeOverlay()

        const result = await user_manager.changeRole(user_id, "USER", null)

        switch (result)
        {
            case "password-required":
            case "password-incorrect":
            case "account-not-found":
                throw Error(`illegal request response "${ result }"`)

            case "success": snackbar_queue.show("User has been demoted."); break
            case "forbidden":
            {
                snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`)
                void navigation.goTo("/settings", true)

                break
            }
            case "self-action": void navigation.goTo("/settings/account", true); break
            case "no-internet": snackbar_queue.show("You're offline. Connect to a network to demote this account."); break
            case "unreachable": snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":     snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":       snackbar_queue.show("Couldn't demote this account. Try again."); break
        }
    }


    async function resetPassword()
    {
        const result = await user_manager.resetPassword(user_id)

        switch(result.kind)
        {
            case "success":
            {
                password_reset_result = {
                    password:   result.temporary_password,
                    expires_at: result.expires_at
                }

                break
            }
            case "forbidden":
            {
                snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`)
                void navigation.goTo("/settings", true)

                break
            }
            case "account-not-found": throw Error(`illegal request response "${ result }"`)
            case "self-action":       void navigation.goTo("/settings/account", true); break
            case "no-internet":       snackbar_queue.show("You're offline. Connect to a network to reset the password of this account."); break
            case "unreachable":       snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":           snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":             snackbar_queue.show("Couldn't reset password for this account. Try again."); break
        }
    }


    async function copyTemporaryPassword(password: string): Promise<void>
    {
        await Clipboard.write({ string: password })
        snackbar_queue.show("Temporary password copied.")
    }


    async function shareTemporaryPassword(temp: TemporaryPassword): Promise<void>
    {
        const { value: can_share } = await Share.canShare()

        if (!can_share)
        {
            await Clipboard.write({ string: temp.password })
            snackbar_queue.show("Temporary password copied.")
            return
        }

        try
        {
            await Share.share({
                title:       "Account password reset",
                text:        `Your account password has been reset. Use this temporary password to log in on ${ session.server.name } until ${ Dates.toDmyFormat(temp.expires_at) }: ${ temp.password }.`,
                dialogTitle: "Share password",
            })
        }
        catch
        {
            // the user closed the share sheet without choosing an app: not an error
        }
    }


    async function signOut()
    {
        navigation.closeOverlay()

        const result = await user_manager.signOut(user_id)

        switch (result)
        {
            case "account-not-found":
                throw Error(`illegal request response "${ result }"`)

            case "success": snackbar_queue.show("User has been signed out across devices."); break
            case "forbidden":
            {
                snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`)
                void navigation.goTo("/settings", true)

                break
            }
            case "self-action": void navigation.goTo("/settings/account", true); break
            case "no-internet": snackbar_queue.show("You're offline. Connect to a network to sign out this account."); break
            case "unreachable": snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":     snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":       snackbar_queue.show("Couldn't sign out this account. Try again."); break
        }
    }


    async function changeStatus(new_status: AccountStatus)
    {
        navigation.closeOverlay()

        const result = await user_manager.changeStatus(user_id, new_status)
        const action = new_status === "ACTIVE" ? "enable" : "disable"

        switch (result)
        {
            case "account-not-found":
                throw Error(`illegal request response "${ result }"`)

            case "success": snackbar_queue.show(`User has been ${ action }d.`); break
            case "last-admin": // what is the best way to handle this?
            case "forbidden":
            {
                snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`)
                void navigation.goTo("/settings", true)

                break
            }
            case "self-action": void navigation.goTo("/settings/account", true); break
            case "no-internet": snackbar_queue.show(`You're offline. Connect to a network to ${ action } this account.`); break
            case "unreachable": snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":     snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":       snackbar_queue.show(`Couldn't ${ action } this account. Try again.`); break
        }
    }


    onMount(async () =>
    {
        const result = await user_manager.refreshOne(user_id)

        switch (result.kind)
        {
            case "not-found":
            {
                snackbar_queue.show("That account does not exist anymore.")
                await navigation.goBack("/settings/users")
                break
            }
            case "self-action":
            {
                void navigation.goTo("/settings/account", true)
                break
            }
            default: break
        }
    })
</script>


<AppPage class = "user-details">
    {#snippet header()}
        <Topbar
            title = "User details"
            onclick = { () => { void navigation.goBack("/settings/users") } }
        />
    {/snippet}

    <AccountSummary
        display_name = { user.display_name }
        username     = { user.username }
        is_muted     = { user.status === "SUSPENDED" }
    />

    <ListSection label = "Details">
        <ListItem
            title   = "Display name"
            caption = { user.display_name }
        />
        <ListItem
            title   = "Username"
            caption = { user.username }
        />
        <ListItem
            title   = "Role"
            caption = { AccountRole.forDisplay(user.role) }
        />
        <ListItem
            title   = "Joined"
            caption = { Dates.timeAgo(user.created_at) }
        />
        <ListItem
            title   = "Status"
            caption = { AccountStatus.forDisplay(user.status) }
        />
    </ListSection>

    <ListSection label = "Actions">
        {#if user.role === "USER"}
            <ListItem
                title   = "Promote"
                caption = "Grant full access to server settings and users"
                href    = "/settings/users/{ user_id }/promote"
            />
        {:else}
            <ListItem
                title   = "Demote"
                caption = "Remove admin access"
                onclick = { () => { navigation.openOverlay({ overlay: "demote" }) }}
            />
        {/if}

        <ListItem
            title   = "Reset password"
            caption = "Set a temporary password for their next login"
            onclick = { () => { navigation.openOverlay({ overlay: "reset-password" }) } }
        />

        <ListItem
            title   = "Sign out everywhere"
            onclick = { () => { navigation.openOverlay({ overlay: "sign-out" }) } }
        />

        {#if user.status === "ACTIVE"}
            <ListItem
                title   = "Disable account"
                caption = "Block login and syncing until re-enabled"
                onclick = { () => { navigation.openOverlay({ overlay: "disable" }) }}
            />
        {:else}
            <ListItem
                title   = "Enable account"
                caption = "Restore access to their account and data"
                onclick = { () => { navigation.openOverlay({ overlay: "enable" }) }}
            />
        {/if}

        <ListItem
            title    = "Delete account"
            caption  = "Permanently remove this account and all stored data"
            href     = "/settings/users/{ user_id }/delete"
            emphasis = "danger"
        />
    </ListSection>
</AppPage>

{#if is_demote_open}
    <Dialog
        title                 = "Demote { user !== undefined ? user.display_name : "user" }?"
        message               = "Removes admin access. Their library stays untouched."
        primary_action_text   = "Demote"
        secondary_action_text = "Cancel"
        primaryAction         = { demote }
        secondaryAction       = { () => { navigation.closeOverlay() } }
    />
{:else if is_reset_pw_open}
    {#if password_reset_result === null}
        <Dialog
            title                 = "Reset password?"
            message               = "Sets a temporary password. They'll be asked to change it at next login."
            primary_action_text   = "Reset"
            secondary_action_text = "Cancel"
            primaryAction         = { resetPassword }
            secondaryAction       = { () => { navigation.closeOverlay() } }
        />
    {:else}
        {@const pw_result = password_reset_result}
        <Dialog
            title                 = "Temporary password?"
            message               = "{ user?.display_name ?? "User" } has been signed out on all devices. Share this password with them so they can log in and choose a new one. It expires { Dates.timeUntil(pw_result.expires_at) } and won't be shown again."
            primary_action_text   = "Share"
            secondary_action_text = "Done"
            primaryAction         = { () => { shareTemporaryPassword(pw_result) } }
            secondaryAction       = { () => { password_reset_result = null; navigation.closeOverlay() } }
        >
            <password-wrapper>
                <p class = "password">{ password_reset_result.password.replace(/(.{4})(?=.)/g, '$1-') }</p>
                <IconButton
                    emphasis = "plain"
                    onclick  = { () => { void copyTemporaryPassword(pw_result.password) } }
                >
                    <Copy />
                </IconButton>
            </password-wrapper>
        </Dialog>
    {/if}
{:else if is_sign_out_open}
    <Dialog
        title                 = "Sign out everywhere?"
        message               = "Ends all active sessions. They'll need to log in again on every device."
        primary_action_text   = "Sign out"
        secondary_action_text = "Cancel"
        primaryAction         = { signOut }
        secondaryAction       = { () => { navigation.closeOverlay() } }
    />
{:else if is_enable_open}
    <Dialog
        title                 = "Enable account?"
        message               = "Restores access with everything as it was before disabling."
        primary_action_text   = "Enable"
        secondary_action_text = "Cancel"
        primaryAction         = { () => { void changeStatus("ACTIVE") } }
        secondaryAction       = { () => { navigation.closeOverlay() } }
    />
{:else if is_disable_open}
    <Dialog
        title                 = "Disable account?"
        message               = "Blocks login and syncing. All data is kept, and you can re-enable it anytime."
        primary_action_text   = "Disable"
        secondary_action_text = "Cancel"
        primaryAction         = { () => { void changeStatus("SUSPENDED") } }
        secondaryAction       = { () => { navigation.closeOverlay() } }
    />
{/if}



<style>
    password-wrapper
    {
        display:          flex;
        flex-direction:   row;
        align-items:      center;
        justify-content:  space-between;
        background-color: var(--bg-overlay-subtle);
        border-radius:    var(--radius-control);
        padding:          var(--space-01) var(--space-02) var(--space-01) var(--space-04);
        font-family:      monospace;
        font-size:        var(--font-size-body-lg);

        :global(svg)
        {
            color: var(--text-neutral-subtle);
        }
    }
</style>
