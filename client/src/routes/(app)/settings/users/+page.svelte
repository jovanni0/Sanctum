<script lang="ts">
    import type { PageProps }   from "./$types"
    import      { onMount }     from "svelte"
    import      { Session }     from "#lib/core/session/session.ts"
    import      { AccountRole } from "#lib/features/account/account-dtos.ts"
    import      AppPage         from "#lib/components/app-page.svelte"
    import      Topbar          from "@sanctum/ui/components/topbar.svelte"
    import      ListSection     from "@sanctum/ui/components/list-section.svelte"
    import      ListItem        from "@sanctum/ui/components/list-item-2.svelte"
    import      Avatar          from "@sanctum/ui/components/avatar.svelte"


    let { data }: PageProps = $props()

    const navigation   = $derived(data.navigation)
    const user_manager = $derived(data.user_manager)
    const session      = $derived(Session.requireAuthenticated(data.session_manager.current))

    const active_users    = $derived(user_manager.users.filter(user => user.status === "ACTIVE"))
    const suspended_users = $derived(user_manager.users.filter(user => user.status === "SUSPENDED"))


    onMount(() =>
    {
        void user_manager.refreshAll()
    })
</script>



<AppPage class = "users">
    {#snippet header()}
        <Topbar
            title = "Users"
            onclick = { () => { void navigation.goBack("/settings") } }
        />
    {/snippet}

    <ListSection label = "Active">
        {#each active_users as user (user.id)}
            {@const is_you = session.user.id === user.id}
            <ListItem
                title   = { is_you ? `${ user.display_name } (You)` : user.display_name }
                caption = "@{ user.username } • { AccountRole.forDisplay(user.role) }"
                href    = { is_you ? "/settings/account/" : `/settings/users/${ user.id }` }
            >
                {#snippet leadingSlot()}
                    <Avatar name = { user.display_name } />
                {/snippet}
            </ListItem>
        {/each}
    </ListSection>

    <ListSection label = "Suspended">
        {#each suspended_users as user (user.id)}
            <ListItem
                title    = { user.display_name }
                caption  = "@{ user.username } • { AccountRole.forDisplay(user.role) }"
                emphasis = "muted"
                href     = "/settings/users/{ user.id }"
            >
                {#snippet leadingSlot()}
                    <Avatar
                        name     = { user.display_name }
                        is_muted = { true }
                    />
                {/snippet}
            </ListItem>
        {/each}
    </ListSection>
</AppPage>
