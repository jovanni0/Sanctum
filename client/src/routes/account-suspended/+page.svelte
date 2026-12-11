<script lang="ts">
    import type { PageProps } from "./$types"
    import      { Session }   from "#lib/core/session/session.ts"
    import      AppPage       from "#lib/components/app-page.svelte"
    import      Button        from "@sanctum/ui/components/button.svelte"
    import      Logo          from "@sanctum/ui/brand/logo.svelte"


    let { data }: PageProps = $props()

    const session_manager = $derived(data.session_manager)
    const session         = $derived(Session.requireAuthenticated(session_manager.current))
    const account_api     = $derived(data.account_api)
    const snackbar_queue  = $derived(data.snackbar_queue)

    let is_checking = $state(false)


    async function recheck(): Promise<void>
    {
        is_checking = true

        const result = await account_api.account()

        switch (result.kind)
        {
            case "success":
            {
                if (result.account.status === "ACTIVE")
                {
                    await session_manager.updateUser(result.account);
                }
                break
            }

            case "account-suspended": snackbar_queue.show("Your account is still suspended."); break
            case "unreachable":       snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":           snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":             snackbar_queue.show("Something went wrong. Try again."); break
        }

        is_checking = false
    }
</script>


<AppPage class = "account-suspended">
    <content-wrapper>
        <Logo
            class = "sanctum-logo"
            size = { 64 }
        />
        <h1 class = "title"  >Account suspended</h1>
        <p  class = "caption">Your account has been suspended. Your data is still on the server, but you cannot access it until the suspension is removed by an admin.</p>
    </content-wrapper>

    <action-wrapper>
        <Button
            onclick = { recheck }
            state   = { is_checking ? "loading" : "default" }
            class   = "snackbar-anchor"
        >
            Recheck
        </Button>

        <Button
            emphasis = "brand"
            onclick  = { () => { void session_manager.signOut() } }
        >
            Sign out
        </Button>
    </action-wrapper>
</AppPage>



<style>
    :global(app-body.account-suspended)
    {
        text-align: center;
        justify-content: center;
    }

    content-wrapper
    {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        flex: 1;
        gap: var(--space-08);

        :global(svg.sanctum-logo)
        {
            fill: var(--text-accent-default);
        }

        h1.title
        {
            font: var(--typography-heading-md);
            font-family: "Lora";
            font-weight: 400;
            margin-bottom: calc(-1 * var(--space-04));
        }

        p.caption
        {
            font: var(--typography-body-md);
        }
    }

    action-wrapper
    {
        display:        flex;
        flex-direction: column;
        gap:            var(--space-02);
    }

    :global(snack-bar)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
