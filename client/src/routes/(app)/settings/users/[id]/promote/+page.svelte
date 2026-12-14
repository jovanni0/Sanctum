<script lang="ts">
    import type { PageProps }         from "./$types"
    import      { Session }           from "#lib/core/session/session.ts"
    import      AppPage               from "#lib/components/app-page.svelte"
    import      Topbar                from "@sanctum/ui/components/topbar.svelte"
    import      TextInput             from "@sanctum/ui/components/text-input.svelte"
    import      Button                from "@sanctum/ui/components/button.svelte"
    import      AccountSummary        from "@sanctum/ui/components/account-summary.svelte"



    let { data }: PageProps = $props()

    const user_id        = $derived(data.user_id)
    const initial_user   = $derived(data.initial_user)
    const session        = $derived(Session.requireAuthenticated(data.session_manager.current))
    const user_manager   = $derived(data.user_manager)
    const navigation     = $derived(data.navigation)
    const snackbar_queue = $derived(data.snackbar_queue)

    let password      = $state("")
    let error_message = $state("")

    const user       = $derived(user_manager.users.find(user => user.id === user_id) ?? initial_user)
    const can_save   = $derived(password !== "")
    const is_loading = $derived(false)


    async function promote(): Promise<void>
    {
        const result = await user_manager.changeRole(user_id, "ADMIN", password)

        switch(result)
        {
            case "success":
            {
                snackbar_queue.show("User promoted to Admin.")
                await navigation.goBack("/settings/users")

                break
            }

            case "password-required":  error_message = "Your password is required for promotion."; break
            case "password-incorrect": error_message = "Incorrect password."; break

            case "forbidden":
            {
                snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`)
                void navigation.goTo("/settings", true)

                break
            }
            case "self-action": void navigation.goTo("/settings/account", true); break
            case "no-internet": snackbar_queue.show("You're offline. Connect to a network to promote this account."); break
            case "unreachable": snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":     snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":       snackbar_queue.show("Couldn't promote this account. Try again."); break

            case "account-not-found":
            {
                snackbar_queue.show("An error occurred.")
                throw Error(`illegal request response "${ result }"`)
            }
        }
    }
</script>



<AppPage class = "promote-account">
    {#snippet header()}
        <Topbar
            title   = "Promote account"
            onclick = { () => { void navigation.goBack("/settings/users") } }
        />
    {/snippet}

    <AccountSummary
        username     = { user.username }
        display_name = { user.display_name }
    />

    <content-wrapper>
        <p class = "explanation">Gives them full access to server settings and user management.</p>

        <TextInput
            label        = "Your password"
            bind:value   = { password }
            error        = { error_message }
            disabled     = { is_loading }
            type         = "password"
            autocomplete = "current-password"
            autofocus
        />
    </content-wrapper>

    <Button
        class   = "snackbar-anchor"
        state   = { is_loading ? "loading" : can_save ? "default" : "disabled" }
        onclick = { promote }
    >
        Promote account
    </Button>
</AppPage>



<style>
    content-wrapper
    {
        display: flex;
        flex-direction: column;
        gap: var(--space-06);
        flex: 1;
    }
</style>
