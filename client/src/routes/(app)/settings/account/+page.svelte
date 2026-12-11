<script lang="ts">
    import type { PageProps }   from "./$types"
    import      { navigation }  from "#lib/composition-root.ts"
    import      { page }        from "$app/state"
    import      { Dates }       from "#lib/core/dates.ts"
    import      { Session }     from "#lib/core/session/session.ts"
    import      { AccountRole } from "#lib/features/account/account-dtos.ts"
    import      AppPage         from "#lib/components/app-page.svelte"
    import      Topbar          from "@sanctum/ui/components/topbar.svelte"
    import      Avatar          from "@sanctum/ui/components/avatar.svelte"
    import      ListSection     from "@sanctum/ui/components/list-section.svelte"
    import      ListItem        from "@sanctum/ui/components/list-item-2.svelte"
    import      Dialog          from "@sanctum/ui/components/dialog.svelte"



    let { data }: PageProps = $props()

    const session_manager = $derived(data.session)
    const session         = $derived(Session.requireAuthenticated(data.session.current))
    const account_api     = $derived(data.account_api)
    const snackbar_queue  = $derived(data.snackbar_queue)

    const display_name = $derived(session.user.display_name)
    const username     = $derived(session.user.username)
    const role         = $derived(session.user.role)
    const joined_at    = $derived(session.user.created_at)
    const server_name  = $derived(session.server.name)
    const server_url   = $derived(session.server.base_url)

    const is_sign_out_open = $derived(page.state.overlay === "sign-out")
    const is_demote_open   = $derived(page.state.overlay === "demote")


    /**
     *  Demote account to USER.
     */
    async function demote(): Promise<void>
    {
        navigation.closeOverlay()

        const result = await account_api.demoteAccount()

        switch (result.kind)
        {
            case "success":
                void session_manager.updateUser(result.account)
                snackbar_queue.show("You're now a regular user.")
                break

            case "last-admin":
                snackbar_queue.show("You're the only administrator. Make someone else an administrator before giving up your access.")
                break

            case "unreachable":
                snackbar_queue.show(`Can't reach ${server_name}. Is it running and on your network?`)
                break

            case "timeout":
                snackbar_queue.show(`${server_name} isn't responding. Try again in a moment.`)
                break

            case "error":
                snackbar_queue.show("Something went wrong. Try again.")
                break
        }
    }
</script>



<AppPage class = "account">
    {#snippet header()}
        <Topbar
            title   = "Account"
            onclick = { () => { void navigation.goBack("/settings") } }
        />
    {/snippet}

    <account-summary>
        <Avatar
            name  = { display_name }
            size  = { 64 }
            class = "account-avatar"
        />
        <p class = "display-name">{ display_name }</p>
        <p class = "username">@{ username }</p>
    </account-summary>

    <ListSection label = "Profile">
        <ListItem
            title   = "Display name"
            caption = { display_name }
            href    = "/settings/account/display-name"
        />
        <ListItem
            title   = "Username"
            caption = { username }
            href    = "/settings/account/username"
        />
        <ListItem
            title   = "Role"
            caption = { AccountRole.forDisplay(role) }
        />
        <ListItem
            title   = "Joined"
            caption = { Dates.toDmyFormat(joined_at) }
        />
    </ListSection>

    <ListSection label = "Security">
        <ListItem
            title   = "Password"
            caption = "Last changed { Dates.timeAgo(session.user.password_changed_at) }"
            href    = "/settings/account/password"
        />
    </ListSection>

    <ListSection label = "Session">
        <ListItem
            title   = "Server"
            caption = "{ server_name } • { server_url }"
        />
        <ListItem
            title   = "Sign out"
            onclick = { () => { void navigation.openOverlay({ overlay: "sign-out" }) } }
        />
    </ListSection>

    <ListSection label = "Account actions">
        {#if role === "ADMIN" }
            <ListItem
                title   = "Demote to user"
                caption = "Lose admin access"
                onclick = { () => { void navigation.openOverlay({ overlay: "demote" }) } }
            />
        {/if}

        <ListItem
            title    = "Delete account"
            caption  = "Permanently remove this account and all stored data"
            href     = "/settings/account/delete-account"
            emphasis = "danger"
        />
    </ListSection>
</AppPage>

{#if is_sign_out_open}
    <Dialog
        title                 = "Sign out?"
        message               = "You'll need your password to sign in to { server_name } again."
        primary_action_text   = "Sign out"
        secondary_action_text = "Cancel"
        primaryAction         = { () => { void session_manager.signOut() } }
        secondaryAction       = { () => { navigation.closeOverlay() } }
    />
{:else if is_demote_open}
    <Dialog
        title                 = "Give up admin access?"
        message               = "You'll become a regular user on { server_name }. Only another administrator can make you an admin again."
        primary_action_text   = "Give up admin"
        secondary_action_text = "Cancel"
        primaryAction         = { demote }
        secondaryAction       = { () => { navigation.closeOverlay() } }
    />
{/if}



<style>
    account-summary
    {
        display:               grid;
        grid-template-columns: auto minmax(0, 1fr);
        grid-template-areas:   "avatar display-name"
                               "avatar username";
        column-gap:             var(--space-03);
        padding-bottom:         var(--space-08);

        :global(avatar-circle.account-avatar)
        {
            grid-area: avatar;
        }

        p.display-name
        {
            grid-area: display-name;
            font:      var(--typography-heading-lg);
        }

        p.username
        {
            grid-area: username;
            font:      var(--typography-body-md);
        }
    }
</style>
