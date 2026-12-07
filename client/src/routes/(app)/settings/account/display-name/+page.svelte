<script lang="ts">
    import type { PageProps }         from "./$types"
    import type { DisplayNameStatus } from "#lib/features/account/display-name-manager.svelte.ts";
    import      { DisplayName }       from "#lib/features/authentication/display-name.ts"
    import      { onMount }           from "svelte"
    import      { Dev }               from "#lib/dev/dev.ts"
    import      AppPage               from "#lib/components/app-page.svelte"
    import      Topbar                from "@sanctum/ui/components/topbar.svelte"
    import      TextInput             from "@sanctum/ui/components/text-input.svelte"
    import      Button                from "@sanctum/ui/components/button.svelte"
    import      Snackbar              from "@sanctum/ui/components/snackbar.svelte"


    let { data }: PageProps = $props()

    const session        = $derived(data.session)
    const manager        = $derived(data.manager)
    const navigation     = $derived(data.navigation)
    const is_gallery     = $derived(data.is_gallery)
    const snackbar_queue = $derived(data.snackbar_queue)

    // svelte-ignore state_referenced_locally
    let display_name = $state(session.current.kind === "authenticated" ? session.current.user.display_name : "")

    const previous_name    = $derived(session.current.kind === "authenticated" ? session.current.user.display_name : "")
    const can_save         = $derived(DisplayName.normalize(display_name) !== previous_name)
    const is_loading       = $derived(manager.status.kind === "saving")
    const server_name      = $derived(session.current.kind === "authenticated" ? session.current.server.name : "")
    const error_message    = $derived(statusToFieldError(manager.status))
    const snackbar_message = $derived(statusToSnackbar(manager.status, server_name))



    async function onUpdate()
    {
        await manager.update(display_name)

        if (manager.status.kind === "success")
        {
            // DEV RULE: the gallery shows the result instead of leaving the page
            if (is_gallery)
            {
                Dev.showPopover(`Saved as "${manager.status.account.display_name}"`)
                return
            }

            await session.updateUser(manager.status.account)
            snackbar_queue.show("Display name updated!")
            await navigation.goBack("/settings/account")
        }
    }


    /**
     *  DEV RULE: type the scenario's name and press Save.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params = new URLSearchParams(location.search)
            const preset = params.get("display_name")

            if (preset !== null)      display_name = preset
            if (params.has("submit")) void onUpdate()
        }
    })


    /**
     *  Converts the `DisplayNameStatus` to an error message to be displayed under the field.
     */
    function statusToFieldError(status: DisplayNameStatus): string
    {
        if (status.kind === "invalid")
        {
            switch (status.reason)
            {
                case "empty":             return "A display name is required."
                case "illegal-character": return "The name should not contain control characters."
                case "too-long":          return `This name is too long.`
            }
        }
        if (status.kind === "display-name-invalid")
        {
            return "This name is not valid."
        }

        return ""
    }


    /**
     *  Converts the `DisplayNameStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: DisplayNameStatus, server: string): string
    {
        switch (status.kind)
        {
            case "no-internet": return "You're offline. Connect to a network to save your name."
            case "unreachable": return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":     return `${server} isn't responding. Try again in a moment.`
            case "error":       return "Something went wrong. Try again."

            default: return ""
        }
    }
</script>



<AppPage class = "change-display-name">
    {#snippet header()}
        <Topbar
            title   = "Display name"
            onclick = { () => { void navigation.goBack("/settings/account") } }
        />
    {/snippet}

    <content-wrapper>
        <p class = "explanation">This is the name others see. Your username stays the same.</p>

        <TextInput
            label           = "Display name"
            bind:value      = { display_name }
            error           = { error_message }
            disabled        = { is_loading }
            character_count = { DisplayName.length(display_name) }
            max_characters  = { DisplayName.max_length }
            autofocus
        />
    </content-wrapper>

    <Button
        class   = "snackbar-anchor"
        state   = { is_loading ? "loading" : can_save ? "default" : "disabled" }
        onclick = { onUpdate }
    >
        Save name
    </Button>

    {#if snackbar_message !== ""}
        <Snackbar
            class       = "change-display-name"
            action_type = "none"
            message     = { snackbar_message }
        />
    {/if}
</AppPage>



<style>
    content-wrapper
    {
        display: flex;
        flex-direction: column;
        gap: var(--space-06);
        flex: 1;
    }

    :global(snack-bar.change-display-name)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
