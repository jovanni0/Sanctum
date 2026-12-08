<script lang="ts">
    import type { PageProps }         from "./$types"
    import type { UsernameStatus }    from "#lib/features/account/username-manager.svelte.ts"
    import      { onMount }           from "svelte"
    import      { Dev }               from "#lib/dev/dev.ts"
    import      { Session }           from "#lib/core/session/session.ts"
    import      { Username }          from "#lib/features/authentication/username.ts"
    import      AppPage               from "#lib/components/app-page.svelte"
    import      Topbar                from "@sanctum/ui/components/topbar.svelte"
    import      TextInput             from "@sanctum/ui/components/text-input.svelte"
    import      Button                from "@sanctum/ui/components/button.svelte"
    import      Snackbar              from "@sanctum/ui/components/snackbar.svelte"



    let { data }: PageProps = $props()

    const session        = $derived(Session.requireAuthenticated(data.session_manager.current))
    const manager        = $derived(data.username_manager)
    const navigation     = $derived(data.navigation)
    const is_gallery     = $derived(data.is_gallery)
    const snackbar_queue = $derived(data.snackbar_queue)

    // svelte-ignore state_referenced_locally
    let username = $state(session.user.username)
    let password = $state("")

    const can_save               = $derived(username !== session.user.username && password !== "")
    const is_loading             = $derived(manager.status.kind === "saving")
    const username_error_message = $derived(statusToFieldError(manager.status))
    const password_error_message = $derived(manager.status.kind === "password-incorrect" ? "Incorrect password." : "")
    const snackbar_message       = $derived(statusToSnackbar(manager.status, session.server.name))



    async function onUpdate()
    {
        await manager.update(username, password)

        if (manager.status.kind === "success")
        {
            // DEV RULE: the gallery shows the result instead of leaving the page
            if (is_gallery)
            {
                Dev.showPopover(`Saved as "${manager.status.account.username}"`)
                return
            }

            await data.session_manager.updateUser(manager.status.account)
            snackbar_queue.show(`Username changed. Use @${manager.status.account.username} to log in next time.`)
            await navigation.goBack("/settings/account")
        }
    }


    /**
     *  DEV RULE: type the scenario's username and password, then press the button.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params          = new URLSearchParams(location.search)
            const preset_username = params.get("username")
            const preset_password = params.get("password")

            if (preset_username !== null) username = preset_username
            if (preset_password !== null) password = preset_password
            if (params.has("submit"))     void onUpdate()
        }
    })


    /**
     *  Converts the `UsernameStatus` to an error message to be displayed under the field.
     */
    function statusToFieldError(status: UsernameStatus): string
    {
        if (status.kind === "invalid")
        {
            switch (status.reason)
            {
                case "too-short":         return "Use at least 3 characters."
                case "too-long":          return "Use at most 32 characters."
                case "illegal-character": return "Use only lowercase letters, digits and _"
            }
        }

        if (status.kind === "username-invalid") return "This name is not valid."
        if (status.kind === "username-taken")   return "This username is already taken."

        return ""
    }


    /**
     *  Converts the `UsernameStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: UsernameStatus, server: string): string
    {
        switch (status.kind)
        {
            case "no-internet": return "You're offline. Connect to a network to save your username."
            case "unreachable": return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":     return `${server} isn't responding. Try again in a moment.`
            case "error":       return "Something went wrong. Try again."

            default: return ""
        }
    }
</script>



<AppPage class = "change-username">
    {#snippet header()}
        <Topbar
            title   = "Username"
            onclick = { () => { void navigation.goBack("/settings/account") } }
        />
    {/snippet}

    <content-wrapper>
        <p class = "explanation">Choose a new username. You'll use it to log in from now on. Enter your current password to confirm it's you.</p>

        <inputs-wrapper>
            <TextInput
                label           = "New username"
                bind:value      = { () => username, (value: string) => { username = value.toLowerCase() } }
                error           = { username_error_message }
                disabled        = { is_loading }
                character_count = { Username.length(username) }
                max_characters  = { Username.max_length }
                spellcheck      = { false }
                autocomplete    = "off"
                autofocus
            />

            <TextInput
                label           = "Current password"
                bind:value      = { password }
                error           = { password_error_message }
                disabled        = { is_loading }
                type            = "password"
                autocomplete    = "current-password"
            />
        </inputs-wrapper>
    </content-wrapper>

    <Button
        class   = "snackbar-anchor"
        state   = { is_loading ? "loading" : can_save ? "default" : "disabled" }
        onclick = { onUpdate }
    >
        Change username
    </Button>

    {#if snackbar_message !== ""}
        <Snackbar
            class       = "change-username"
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

        inputs-wrapper
        {
            display:        flex;
            flex-direction: column;
            gap:            var(--space-02);
        }
    }

    :global(snack-bar.change-username)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
