<script lang="ts">
    import type { PageProps }  from "./$types"
    import      { onMount }    from "svelte"
    import      { navigation } from "#lib/composition-root.ts"
    import      AppPage        from "#lib/components/app-page.svelte"
    import      Button         from "@sanctum/ui/components/button.svelte"
    import      DiscoveryRadar from "#lib/elements/discovery-radar.svelte"
    import      ListItem       from "@sanctum/ui/components/list-item.svelte"


    let { data }: PageProps = $props()

    const discovery       = $derived(data.discovery)
    const session_manager = $derived(data.session_manager)

    const servers            = $derived(discovery.servers)
    const server_ids         = $derived(servers.map(server => server.id))
    const is_searching       = $derived(discovery.status === "scanning")
    const is_search_finished = $derived(discovery.status !== "scanning")
    const are_servers_found  = $derived(discovery.servers.length > 0)
    const has_permissions    = $derived(discovery.status !== "permission-denied")
    const has_wifi_access    = $derived(discovery.status !== "no-wifi")
    const has_failed         = $derived(discovery.status === "error")


    /**
     *  Set the session to the selected server.
     */
    async function pickServer(id: string): Promise<void>
    {
        const server = discovery.servers.find(server => server.id === id)

        if (server === undefined)
        {
            // log error
            return
        }

        await session_manager.connect({
            base_url: server.address,
            name: server.name
        })

        void navigation.goTo("/login")
    }


    /**
     *  Stop discovery scans on page unmount.
     */
    onMount(() =>
    {
        return () => discovery.stop()
    })
</script>



<AppPage class = "discovery">
    {#if !has_permissions}
        <content-wrapper>
            <h1 class = "title"  >Local network access is off</h1>
            <p  class = "caption">Allow it in Settings so Sanctum can find your server.</p>
        </content-wrapper>

        <action-wrapper>
            <Button
                onclick = { () => undefined }
                class   = { !is_search_finished ? "main-action hidden" : "main-action" }
            >
                Open settings
            </Button>

            <Button
                emphasis = "brand"
                onclick  = { () => void navigation.goTo("/server-address", true )}
            >
                Enter address manually
            </Button>
        </action-wrapper>

    {:else if !has_wifi_access}
        <content-wrapper>
            <h1 class = "title"  >No Wi-Fi</h1>
            <p  class = "caption">Connect to Wi-Fi to find servers on your network.</p>
        </content-wrapper>

        <action-wrapper>
            <Button
                onclick = { () => void discovery.start() }
                class   = "main-action"
            >Try again</Button>

            <Button
                emphasis = "brand"
                onclick  = { () => void navigation.goTo("/server-address", true )}
            >
                Enter address manually
            </Button>
        </action-wrapper>

    {:else if has_failed}
        <content-wrapper>
            <h1 class = "title"  >Search failed</h1>
            <p  class = "caption">Something went wrong. Try again, or enter the address manually.</p>
        </content-wrapper>

        <action-wrapper>
            <Button
                onclick = { () => void discovery.start() }
                class   = "main-action"
            >
                Search again
            </Button>

            <Button
                emphasis = "brand"
                onclick  = { () => void navigation.goTo("/server-address", true )}
            >
                Enter address manually
            </Button>
        </action-wrapper>

    {:else}
        <content-wrapper>
            {#if !is_searching && !are_servers_found}
                <h1 class = "title"  >No servers found</h1>
                <p  class = "caption">Make sure the server is running and on the same Wi-Fi.</p>
            {:else}
                <h1 class = "title" >Looking for your library</h1>
                <p  class = "caption">
                    { is_searching ? "Searching your local network for a Sanctum server." : "Pick your server, or search again." }
                </p>

                <DiscoveryRadar
                    servers      = { server_ids }
                    is_searching = { is_searching }
                    class        = { are_servers_found ? "minify" : undefined }
                />

                <server-list
                    class:collapsed = { !are_servers_found }
                    class           = "show-scrollbar"
                >
                    {#each servers as server (server.id)}
                        <ListItem
                            value   = { server.name }
                            caption = { server.address }
                            onclick = { () => { void pickServer(server.id) } }
                        />
                    {/each}
                </server-list>
            {/if}
        </content-wrapper>

        <action-wrapper>
            <Button
                onclick = { () => void discovery.start() }
                class   = { !is_search_finished ? "main-action hidden" : "main-action" }
            >
                Search again
            </Button>

            <Button
                emphasis = "brand"
                onclick  = { () => void navigation.goTo("/server-address", true )}
            >
                Enter address manually
            </Button>
        </action-wrapper>
    {/if}
</AppPage>



<style>
    :global(app-body.discovery)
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

        :global(discovery-radar.minify)
        {
            width: 200px;
        }

        server-list
        {
            display:        flex;
            flex-direction: column;
            align-self:     stretch;
            height:         25vh;
            overflow:       hidden auto;
            transition:     height 400ms ease;

            &.collapsed
            {
                height:     0;
                margin-top: calc(-1 * var(--space-08));
            }
        }
    }

    action-wrapper
    {
        display:        flex;
        flex-direction: column;
        gap:            var(--space-02);

        :global(.main-action)
        {
            transition: opacity 200ms ease, visibility 200ms;

            &.hidden
            {
                opacity:    0;
                visibility: hidden;
            }
        }
    }
</style>
