<script lang="ts">
    import type { PageProps }     from "./$types"
    import type { AccountStatus } from "#lib/features/account/account-manager.svelte.ts"
    import      { Dev }           from "#lib/dev/dev.ts"
    import      { onMount }       from "svelte"
    import      { Session }       from "#lib/core/session/session.ts"
    import      AppPage           from "#lib/components/app-page.svelte"
    import      Topbar            from "@sanctum/ui/components/topbar.svelte"
    import      TextInput         from "@sanctum/ui/components/text-input.svelte"
    import      Button            from "@sanctum/ui/components/button.svelte"
    import      Snackbar          from "@sanctum/ui/components/snackbar.svelte"



    let { data }: PageProps = $props()

    const session          = $derived(data.session_manager)
    const current_session  = $derived(Session.requireAuthenticated(data.session_manager.current))
    const manager          = $derived(data.account_manager)
    const navigation       = $derived(data.navigation)
    const snackbar_queue   = $derived(data.snackbar_queue)
    const is_gallery       = $derived(data.is_gallery)

    let password = $state("")

    const can_continue     = $derived(password !== "" && manager.status.kind !== "last-admin")
    const is_loading       = $derived(manager.status.kind === "deleting")
    const error_message    = $derived(manager.status.kind === "password-incorrect" ? "Incorrect password." : "")
    const is_last_admin    = $derived(manager.status.kind === "last-admin")
    const snackbar_message = $derived(statusToSnackbar(manager.status, current_session.server.name))



    async function onDelete()
    {
        await manager.delete(password)

        if (manager.status.kind === "success")
        {
            // DEV RULE: the gallery shows the result instead of leaving the page
            if (is_gallery)
            {
                Dev.showPopover("Account deleted!")
                return
            }

            snackbar_queue.show("Your account was deleted.")
            await session.signOut()
        }
    }


    /**
     *  DEV RULE: type the scenario's password, then press the button.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params = new URLSearchParams(location.search)
            const preset = params.get("password")

            if (preset !== null)      password = preset
            if (params.has("submit")) void onDelete()
        }
    })


    /**
     *  Converts the `AccountStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: AccountStatus, server: string): string
    {
        switch (status.kind)
        {
            case "no-internet": return "You're offline. Connect to a network to delete your account."
            case "unreachable": return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":     return `${server} isn't responding. Try again in a moment.`
            case "error":       return "Something went wrong. Try again."

            default: return ""
        }
    }
</script>



<AppPage class = "delete-account">
    {#snippet header()}
        <Topbar
            title   = "Delete account"
            onclick = { () => { void navigation.goBack("/settings/account") } }
        />
    {/snippet}

    <content-wrapper>
        <p class = "explanation">This permanently deletes your account on {current_session.server.name}. <strong>It can't be undone.</strong> Your books, covers, reading progress, shelves and notes are deleted. <strong>No information will remain</strong> on the server. You'll be signed out on all your devices.</p>

        {#if is_last_admin}
            <p class = "warning">You're the only administrator. Make someone else an administrator before deleting your account.</p>
        {/if}

        <TextInput
            label           = "Password"
            bind:value      = { password }
            error           = { error_message }
            disabled        = { is_loading }
            caption         = "Enter your password to confirm."
            type         = "password"
            autocomplete = "current-password"
            autofocus
        />
    </content-wrapper>

    <Button
        class    = "snackbar-anchor"
        emphasis = "danger"
        state    = { is_loading ? "loading" : can_continue ? "default" : "disabled" }
        onclick  = { onDelete }
    >
        Delete account
    </Button>

    {#if snackbar_message !== ""}
        <Snackbar
            class       = "delete-account"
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

        p.warning
        {
            color: var(--text-warning-default);
        }
    }

    :global(snack-bar.delete-account)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
