<script lang="ts">
    import type { PageProps }         from "./$types"
    import type { NewPasswordStatus } from "#lib/features/account/new-password-manager.svelte.ts"
    import      { onMount }           from "svelte"
    import      { Session }           from "#lib/core/session/session.ts"
    import      { Dev }               from "#lib/dev/dev.ts"
    import      { NewPassword }       from "#lib/features/authentication/new-password.ts"
    import      AppPage               from "#lib/components/app-page.svelte"
    import      Topbar                from "@sanctum/ui/components/topbar.svelte"
    import      TextInput             from "@sanctum/ui/components/text-input.svelte"
    import      Button                from "@sanctum/ui/components/button.svelte"
    import      Snackbar              from "@sanctum/ui/components/snackbar.svelte"
    import {navigation} from "#lib/composition-root.ts";



    let { data }: PageProps = $props()

    const session_manager = $derived(data.session_manager)
    const session         = $derived(Session.requireAuthenticated(data.session_manager.current))
    const manager         = $derived(data.new_password_manager)
    const is_gallery      = $derived(data.is_gallery)
    const snackbar_queue  = $derived(data.snackbar_queue)

    let new_password     = $state("")

    const can_save         = $derived(new_password !== "")
    const is_loading       = $derived(manager.status.kind === "saving")
    const snackbar_message = $derived(statusToSnackbar(manager.status, session.server.name))

    const new_password_error_message = $derived(statusToNewPasswordFieldError(manager.status))



    async function onUpdate()
    {
        await manager.update(new_password)

        if (manager.status.kind === "success")
        {
            // DEV RULE: the gallery shows the result instead of leaving the page
            if (is_gallery)
            {
                Dev.showPopover("Password set!")
                return
            }

            await data.session_manager.signIn(manager.status.token, manager.status.account)
            snackbar_queue.show("Password changed.")
        }
    }


    /**
     *  DEV RULE: type the scenario's password, then press the button.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params     = new URLSearchParams(location.search)
            const preset_new = params.get("new_password")

            if (preset_new !== null)  new_password = preset_new
            if (params.has("submit")) void onUpdate()
        }
    })


    /**
     *  Converts the `NewPasswordStatus` to an error message to be displayed under the current password field.
     */
    function statusToNewPasswordFieldError(status: NewPasswordStatus): string
    {
        if (status.kind === "password-illegal")
        {
            switch (status.reason)
            {
                case "too-short": return `Use at least ${NewPassword.min_length} characters.`
                case "too-long":  return `Use at most ${NewPassword.max_length} characters.`
            }
        }

        if (status.kind === "password-invalid")
        {
            return "Pick a password different from the temporary one."
        }

        return ""
    }


    /**
     *  Converts the `NewPasswordStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: NewPasswordStatus, server: string): string
    {
        switch (status.kind)
        {
            case "password-change-not-required": return "Your password was already changed."
            case "no-internet":                  return "You're offline. Connect to a network to save your password."
            case "unreachable":                  return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":                      return `${server} isn't responding. Try again in a moment.`
            case "error":                        return "Something went wrong. Try again."

            default: return ""
        }
    }
</script>



<AppPage class = "new-password">
    {#snippet header()}
        <Topbar title = "New password" />
    {/snippet}

    <content-wrapper>
        <p class = "explanation">Your password has been reset. Pick a new password to use for this account.</p>

        <TextInput
            label        = "New password"
            bind:value   = { new_password }
            error        = { new_password_error_message }
            disabled     = { is_loading }
            caption      = "At least {NewPassword.min_length} characters."
            type         = "password"
            autocomplete = "new-password"
            autofocus
        />
    </content-wrapper>

    <action-wrapper>
        <Button
            class   = "snackbar-anchor"
            state   = { is_loading ? "loading" : can_save ? "default" : "disabled" }
            onclick = { onUpdate }
        >
            Change password
        </Button>

        <Button
            emphasis = "brand"
            onclick  = { () => { void session_manager.signOut() } }
        >
            Sign out
        </Button>
    </action-wrapper>

    {#if snackbar_message !== ""}
        <Snackbar
            class       = "new-password"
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

    action-wrapper
    {
        display:        flex;
        flex-direction: column;
        gap:            var(--space-02);
    }

    :global(snack-bar.new-password)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
