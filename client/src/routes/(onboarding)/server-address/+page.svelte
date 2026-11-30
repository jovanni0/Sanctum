<script lang="ts">
    import type { PageProps }          from "./$types";
    import      { onMount }            from "svelte";
    import      { dev }                from "$app/env";
    import      { ServerAddressUtils } from "#lib/address/server-address-utils.ts";
    import      AppPage                from "#lib/components/app-page.svelte"
    import      Button                 from "@sanctum/ui/components/button.svelte"
    import      Logo                   from "@sanctum/ui/brand/logo.svelte"
    import      TextInput              from "@sanctum/ui/components/text-input.svelte"
    import      Snackbar               from "@sanctum/ui/components/snackbar.svelte";
    import      { session_manager }    from "#lib/composition-root.ts";
    import      { goto }               from "$app/navigation";


    let { data }: PageProps = $props()

    let address = $state("")

    const checker                = $derived(data.checker)
    const is_discovery_available = $derived(data.is_discovery_available)
    const error_message          = $derived(ServerAddressUtils.statusToFieldError(checker.status))
    const is_loading             = $derived(checker.status === "checking")
    const is_offline             = $derived(checker.status === "offline")
    const can_continue           = $derived(address.trim().length > 0)


    async function checkServer()
    {
        await checker.check(address)

        if (checker.server !== null)
        {
            await session_manager.connect(checker.server)
            await goto("/login")
        }
    }


    $effect(() =>
    {
        if (dev && checker.status === "success")
        {
            window.location = "/login"
        }
    })


    onMount(() =>
    {
        if (dev)
        {
            const params = new URLSearchParams(location.search)
            const preset = params.get("address")

            if (preset !== null)
            {
                address = preset

                if (params.has("check"))
                {
                    void checker.check(preset)
                }
            }
        }
    })
</script>



<AppPage class = "server-address">
    <content-wrapper>
        <Logo
            class = "sanctum-logo"
            size = { 64 }
        />
        <h1 class = "title"  >Server address</h1>
        <p  class = "caption">Check you are connected to the same network and port 7490 is exposed.</p>
        <TextInput
            label       = "Address"
            bind:value  = { address }
            placeholder = "https://example.com:7490"
            error       = { error_message }
            disabled    = { is_loading }
        />
    </content-wrapper>

    <action-wrapper>
        <Button
            onclick = { checkServer }
            state   = { is_loading ? "loading" : can_continue ? "default" : "disabled" }
            class   = "snackbar-anchor"
        >
            Continue
        </Button>

        {#if is_discovery_available}
            <Button
                emphasis = "brand"
                href     = "/auto-discovery"
            >
                Auto-discovery
            </Button>
        {:else}
            <Button
                emphasis = "brand"
                state    = "disabled"
            >
                Auto-discovery is unavailable on web
            </Button>
        {/if}
    </action-wrapper>

    {#if is_offline}
        <Snackbar
            action_type = "none"
            message     = "You're offline."
        />
    {/if}
</AppPage>



<style>
    :global(app-body.server-address)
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

        :global(button.snackbar-anchor)
        {
            anchor-name: --snackbar-anchor;
        }
    }

    :global(snack-bar)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
