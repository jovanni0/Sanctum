<script lang="ts">
    import type { PageProps }         from "./$types"
    import type { PasswordStatus }    from "#lib/features/account/password-manager.svelte.ts"
    import      { Dev }               from "#lib/dev/dev.ts"
    import      { onMount }           from "svelte"
    import      { Session }           from "#lib/core/session/session.ts"
    import      { NewPassword }       from "#lib/features/authentication/new-password.ts"
    import      AppPage               from "#lib/components/app-page.svelte"
    import      Topbar                from "@sanctum/ui/components/topbar.svelte"
    import      TextInput             from "@sanctum/ui/components/text-input.svelte"
    import      Button                from "@sanctum/ui/components/button.svelte"
    import      Snackbar              from "@sanctum/ui/components/snackbar.svelte"



    let { data }: PageProps = $props()

    const session        = $derived(Session.requireAuthenticated(data.session_manager.current))
    const manager        = $derived(data.manager)
    const navigation     = $derived(data.navigation)
    const is_gallery     = $derived(data.is_gallery)
    const snackbar_queue = $derived(data.snackbar_queue)

    let current_password = $state("")
    let new_password     = $state("")

    const can_save         = $derived(current_password !== "" && new_password !== "")
    const is_loading       = $derived(manager.status.kind === "saving")
    const snackbar_message = $derived(statusToSnackbar(manager.status, session.server.name))

    const current_password_error_message = $derived(manager.status.kind === "password-incorrect" ? "Incorrect password." : "")
    const new_password_error_message     = $derived(statusToNewPasswordFieldError(manager.status))



    async function onUpdate()
    {
        await manager.update(current_password, new_password)

        if (manager.status.kind === "success")
        {
            // DEV RULE: the gallery shows the result instead of leaving the page
            if (is_gallery)
            {
                Dev.showPopover("Password updated!")
                return
            }

            await data.session_manager.signIn(manager.status.token, manager.status.account)
            snackbar_queue.show("Password changed. Other devices have been signed out.")
            await navigation.goBack("/settings/account")
        }
    }


    /**
     *  DEV RULE: type the scenario's passwords, then press the button.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params           = new URLSearchParams(location.search)
            const preset_current   = params.get("current_password")
            const preset_new       = params.get("new_password")

            if (preset_current !== null) current_password = preset_current
            if (preset_new !== null)     new_password     = preset_new
            if (params.has("submit"))    void onUpdate()
        }
    })


    /**
     *  Converts the `PasswordStatus` to an error message to be displayed under the current password field.
     */
    function statusToNewPasswordFieldError(status: PasswordStatus): string
    {
        if (status.kind === "password-illegal")
        {
            switch (status.reason)
            {
                case "too-short": return `Use at least ${NewPassword.min_length} characters.`
                case "too-long":  return `Use at most ${NewPassword.max_length} characters.`
            }
        }

        if (status.kind === "password-invalid")   return "This password is not valid."
        if (status.kind === "password-identical") return "This password matches the current one."

        return ""
    }


    /**
     *  Converts the `PasswordStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: PasswordStatus, server: string): string
    {
        switch (status.kind)
        {
            case "no-internet": return "You're offline. Connect to a network to save your password."
            case "unreachable": return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":     return `${server} isn't responding. Try again in a moment.`
            case "error":       return "Something went wrong. Try again."

            default: return ""
        }
    }
</script>



<AppPage class = "change-password">
    {#snippet header()}
        <Topbar
            title   = "Password"
            onclick = { () => { void navigation.goBack("/settings/account") } }
        />
    {/snippet}

    <content-wrapper>
        <p class = "explanation">Choose a new password. You'll stay signed in here, but you'll need to sign in again on your other devices.</p>

        <inputs-wrapper>
            <TextInput
                label        = "Current password"
                bind:value   = { current_password }
                error        = { current_password_error_message }
                disabled     = { is_loading }
                type         = "password"
                autocomplete = "current-password"
                autofocus
            />

            <TextInput
                label        = "New password"
                bind:value   = { new_password }
                error        = { new_password_error_message }
                disabled     = { is_loading }
                caption      = "At least {NewPassword.min_length} characters."
                type         = "password"
                autocomplete = "new-password"
            />
        </inputs-wrapper>
    </content-wrapper>

    <Button
        class   = "snackbar-anchor"
        state   = { is_loading ? "loading" : can_save ? "default" : "disabled" }
        onclick = { onUpdate }
    >
        Change password
    </Button>

    {#if snackbar_message !== ""}
        <Snackbar
            class       = "change-password"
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

    :global(snack-bar.change-password)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
