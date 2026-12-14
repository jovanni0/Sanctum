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

    const user = $derived(user_manager.users.find(user => user.id === user_id) ?? initial_user)

    let password = $state("")
    let username = $state("")

    let password_error_message = $state("")
    let username_error_message = $state("")

    const can_save   = $derived(password !== "" && username_error_message === "")
    const is_loading = $derived(false)


    async function deleteUser(): Promise<void>
    {
        const result = await user_manager.deleteUser(user_id, password)

        switch(result)
        {
            case "success":
            {
                snackbar_queue.show("User deleted.")
                await navigation.goBack("/settings/users")

                break
            }
            case "password-invalid":
            {
                password_error_message = "Incorrect password."
                break
            }

            case "forbidden":
            {
                snackbar_queue.show(`You're no longer an administrator on ${ session.server.name}.`)
                void navigation.goTo("/settings", true)

                break
            }
            case "self-action": void navigation.goTo("/settings/account", true); break
            case "no-internet": snackbar_queue.show("You're offline. Connect to a network to delete this account."); break
            case "unreachable": snackbar_queue.show(`Can't reach ${ session.server.name }. Is it running and on your network?`); break
            case "timeout":     snackbar_queue.show(`${ session.server.name } isn't responding. Try again in a moment.`); break
            case "error":       snackbar_queue.show("Couldn't delete this account. Try again."); break

            case "account-not-found":
            {
                snackbar_queue.show("An error occurred.")
                throw Error(`illegal request response "${ result }"`)
            }
        }
    }

    function checkUsername()
    {
        username_error_message = username !== user.username ? "Username does not match" : ""
    }
</script>



<AppPage class = "delete-account">
    {#snippet header()}
        <Topbar
            title   = "Delete account"
            onclick = { () => { void navigation.goBack("/settings/users") } }
        />
    {/snippet}

    <AccountSummary
        username     = { user.username }
        display_name = { user.display_name }
    />

    <content-wrapper>
        <p class = "explanation">This permanently deletes their account on { session.server.name }. <strong>It can't be undone.</strong> Their books, covers, reading progress, shelves and notes are deleted. <strong>No information will remain</strong> on the server. They'll be signed out on all their devices.</p>

        <inputs-wrapper>
            <TextInput
                label        = "Account username"
                placeholder  = { user.username }
                bind:value   = { username }
                error        = { username_error_message }
                disabled     = { is_loading }
                autofocus
                onfocusout   = { checkUsername }
            />

            <TextInput
                label        = "Your password"
                bind:value   = { password }
                error        = { password_error_message }
                disabled     = { is_loading }
                type         = "password"
                autocomplete = "current-password"
            />
        </inputs-wrapper>
    </content-wrapper>

    <Button
        emphasis = "danger"
        class    = "snackbar-anchor"
        state    = { is_loading ? "loading" : can_save ? "default" : "disabled" }
        onclick  = { deleteUser }
    >
        Delete account
    </Button>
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
</style>
