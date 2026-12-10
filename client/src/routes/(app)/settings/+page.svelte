<script lang="ts">
    import AppPage     from "#lib/components/app-page.svelte"
    import Topbar      from "@sanctum/ui/components/topbar.svelte"
    import ListSection from "@sanctum/ui/components/list-section.svelte"
    import ListItem    from "@sanctum/ui/components/list-item-2.svelte"
    import Avatar      from "@sanctum/ui/components/avatar.svelte"
    import type { PageProps } from "./$types"
    import {Session} from "#lib/core/session/session.ts";

    let { data }: PageProps = $props()

    const session = $derived(Session.requireAuthenticated(data.session.current))
</script>



<AppPage class = "settings">
    {#snippet header()}
        <Topbar
            title   = "Settings"
            onclick = { () => { /* empty */ } }
        />
    {/snippet}

    <ListSection>
        <ListItem
            title   = "Account"
            caption = "@{ session.user.username } • { session.server.name }"
            href    = "/settings/account"
        >
            {#snippet leadingSlot()}
                <Avatar name ={ session.user.display_name } />
            {/snippet}
        </ListItem>
    </ListSection>

    {#if session.user.role === "ADMIN"}
        <ListSection label = "Administration">
            <ListItem
                title   = "Invites"
                href    = "/settings/invites"
            />
            <ListItem
                title   = "Users"
                href    = "/settings/users"
            />
        </ListSection>
    {/if}
</AppPage>



<style>
    :global(app-body.settings > :first-child)
    {
        padding-top: 0;
    }
</style>
