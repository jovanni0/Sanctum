<script lang="ts">
    import AppPage     from "#lib/components/app-page.svelte"
    import Topbar      from "@sanctum/ui/components/topbar.svelte"
    import ListSection from "@sanctum/ui/components/list-section.svelte"
    import ListItem    from "@sanctum/ui/components/list-item-2.svelte"
    import Avatar      from "@sanctum/ui/components/avatar.svelte"
    import type { PageProps } from "./$types"

    let { data }: PageProps = $props()

    const session = $derived(data.session)

    const username    = $derived(session.current.kind === "authenticated" ? session.current.user.username : "")
    const server_name = $derived(session.current.kind === "authenticated" ? session.current.server.name : "")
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
            caption = "@{ username } • { server_name }"
            href    = "/settings/account"
        >
            {#snippet leadingSlot()}
                <Avatar
                    name ={ username }
                />
            {/snippet}
        </ListItem>
    </ListSection>

    <ListSection label = "Administration">
        <ListItem
            title   = "Invites"
            caption = "2 pending"
            href    = "/settings/invites"
        />
        <ListItem
            title   = "Users"
            caption = "5 active • 1 suspended"
            href    = "/settings/users"
        />
    </ListSection>
</AppPage>



<style>
    :global(app-body.settings > :first-child)
    {
        padding-top: 0;
    }
</style>
