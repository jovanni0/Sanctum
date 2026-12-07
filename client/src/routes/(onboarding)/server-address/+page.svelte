<script lang="ts">
    import type { PageProps }       from "./$types"
    import type { AddressStatus }   from "#lib/features/server-address/server-address.svelte.ts"
    import      { onMount }         from "svelte"
    import      { navigation }      from "#lib/composition-root.ts"
    import      { session_manager } from "#lib/composition-root.ts"
    import      { Dev }             from "#lib/dev/dev.ts"
    import      AppPage             from "#lib/components/app-page.svelte"
    import      Button              from "@sanctum/ui/components/button.svelte"
    import      Logo                from "@sanctum/ui/brand/logo.svelte"
    import      TextInput           from "@sanctum/ui/components/text-input.svelte"
    import      Snackbar            from "@sanctum/ui/components/snackbar.svelte"



    let { data }: PageProps = $props()

    let address         = $state("")
    let checked_address = $state<string | null>(null)

    const checker       = $derived(data.checker)
    const has_discovery = $derived(data.has_discovery)
    const is_gallery    = $derived(data.is_gallery)

    // the result only applies while the field still holds the address it was checked for:
    // editing the address clears the error or warning and puts the button back to "Continue"
    const is_result_current   = $derived(checked_address === address)
    const error_message       = $derived(is_result_current ? statusToFieldError(checker.status) : "")
    const warning_message     = $derived(is_result_current ? statusToFieldWarning(checker.status) : "")
    const is_loading          = $derived(checker.status.kind === "checking")
    const is_offline          = $derived(checker.status.kind === "offline")
    const is_public_cleartext = $derived(is_result_current && checker.status.kind === "public-http")
    const can_continue        = $derived(address.trim().length > 0)



    async function checkServer(): Promise<void>
    {
        checked_address = address
        await checker.check(address)

        if (!is_gallery && checker.status.kind === "success")
        {
            await session_manager.connect(checker.status.server)
            void navigation.goTo("/login")
        }
    }


    /**
     *  The second click in warning mode: the user accepted the unencrypted connection.
     */
    async function forceHttpServer(): Promise<void>
    {
        if (checker.status.kind !== "public-http")
        {
            throw new Error("`forceHttpServer` should not be called unless server is `public-http`")
        }

        if (is_gallery)
        {
            Dev.showPopover(`Connected anyway (unencrypted) to ${checker.status.server.name}`)
            return
        }

        await session_manager.connect(checker.status.server)
        void navigation.goTo("/login")
    }


    /**
     *  Converts the `CheckStatus` to an error message to be displayed under the address field.
     */
    function statusToFieldError(status: AddressStatus): string
    {
        switch (status.kind)
        {
            case "idle":
            case "checking":
            case "success":
            case "public-http":
            case "offline":  return ""

            case "invalid":          return "Enter an address like 192.168.1.10:7490."
            case "unreachable":      return "Nothing is answering. Check the server and port."
            case "timeout":          return "No response. Check the address and your Wi-Fi."
            case "not-sanctum":      return "Found a server, but it isn't Sanctum."
            case "server-outdated":  return "This server is outdated. Update it to connect."
            case "app-outdated":     return "This app is outdated. Update it to connect."
            case "http-mismatch":    return "The web app can only connect to HTTPS servers."
            case "error":            return "Something went wrong. Try again."
        }
    }


    /**
     *  Converts the `AddressStatus` to a warning message to be displayed under the address field.
     */
    function statusToFieldWarning(status: AddressStatus): string
    {
        return status.kind === "public-http"
            ? "This server is on the internet but uses HTTP. Your password could be read by others."
            : ""
    }


    /**
     *  DEV RULE: after a successful address check navigate away.
     */
    $effect(() =>
    {
        if (is_gallery && checker.status.kind === "success")
        {
            Dev.showPopover(`Connected to ${checker.status.server.name}`)
        }
    })


    /**
     *  DEV RULE: trigger check based on search parameter.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params = new URLSearchParams(location.search)
            const preset = params.get("address")

            if (preset !== null)
            {
                address         = preset
                checked_address = preset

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
            warning     = { warning_message }
            disabled    = { is_loading }
        />
    </content-wrapper>

    <action-wrapper>
        <Button
            onclick = { is_public_cleartext ? forceHttpServer : checkServer }
            state   = { is_loading ? "loading" : can_continue ? "default" : "disabled" }
            class   = "snackbar-anchor"
        >
            { is_public_cleartext ? "Connect anyway" : "Continue" }
        </Button>

        {#if has_discovery}
            <Button
                emphasis = "brand"
                onclick  = { () => void navigation.goTo("/discovery", true )}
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
            message     = "You're offline. Connect to a network first."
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
