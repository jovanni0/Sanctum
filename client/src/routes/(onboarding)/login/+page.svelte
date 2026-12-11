<script lang="ts">
    import type { PageProps }   from "./$types"
    import type { LoginStatus } from "#lib/features/authentication/login-manager.svelte.ts"
    import      { onMount }     from "svelte"
    import      { Dev }         from "#lib/dev/dev.ts"
    import      { navigation }  from "#lib/composition-root.ts"
    import      AppPage         from "#lib/components/app-page.svelte"
    import      Button          from "@sanctum/ui/components/button.svelte"
    import      Logo            from "@sanctum/ui/brand/logo.svelte"
    import      TextInput       from "@sanctum/ui/components/text-input.svelte"
    import      Snackbar        from "@sanctum/ui/components/snackbar.svelte"
    import      Topbar          from "@sanctum/ui/components/topbar.svelte"



    let { data }: PageProps = $props()

    const manager         = $derived(data.manager)
    const server_name     = $derived(data.server.name)
    const session_manager = $derived(data.session)
    const is_gallery      = $derived(data.is_gallery)

    let username:       string = $state("")
    let password:       string = $state("")

    const password_error        = $derived(statusToFieldError(manager.status))
    const is_credentials_error = $derived(manager.status.kind === "invalid-credentials")
    const snackbar_message      = $derived(statusToSnackbar(manager.status, server_name))
    const is_loading            = $derived(manager.status.kind === "checking")
    const can_continue          = $derived(username.trim() !== "" && password.trim() !== "")



    /**
     *  Validates credentials and navigates away.
     */
    async function checkCredentials(): Promise<void>
    {
        await manager.check(username, password)

        if (!is_gallery && manager.status.kind === "success")
        {
            await session_manager.signIn(manager.status.token, manager.status.account)
        }
    }


    /**
     *  Converts the `LoginStatus` to an error message to be displayed under the login field.
     */
    function statusToFieldError(status: LoginStatus): string
    {
        switch (status.kind)
        {
            case "invalid-credentials":        return "Wrong username or password."

            case "idle":
            case "checking":
            case "success":
            case "no-internet":
            case "account-suspended":
            case "temporary-password-expired":
            case "unreachable":
            case "timeout":
            case "error":
                return ""
        }
    }


    /**
     *  Converts the `LoginStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: LoginStatus, server: string): string
    {
        switch (status.kind)
        {
            case "account-suspended":          return "This account is suspended. Contact the server administrator."
            case "no-internet":                return "You're offline. Connect to a network to log in."
            case "unreachable":                return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":                    return `${server} isn't responding. Try again in a moment.`
            case "error":                      return "Something went wrong. Try again."
            case "temporary-password-expired": return "Temporary password has expired. Ask an admin to generate another one."

            case "idle":
            case "checking":
            case "success":
            case "invalid-credentials":
                return ""
        }
    }


    /**
     *  DEV RULE: after a successful login navigate away.
     */
    $effect(() =>
    {
        if (is_gallery && manager.status.kind === "success")
        {
            Dev.showPopover(`Logged in as ${manager.status.account.username}, ${manager.status.account.role}`)
        }
    })


    /**
     *  DEV RULE: trigger action based on search parameter.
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
            if (params.has("submit"))     void checkCredentials()
        }
    })
</script>



<AppPage class = "login">
    {#snippet header()}
        <Topbar
            title   = { server_name }
            onclick = { () => void session_manager.disconnect() }
        />
    {/snippet}

    <content-wrapper>
        <Logo
            class = "sanctum-logo"
            size = { 64 }
        />
        <h1 class = "title"  >Log in</h1>
        <p  class = "caption">If you forgot the credentials, have the server admin reset them.</p>

        <form-wrapper>
            <TextInput
                label       = "Username"
                bind:value  = { username }
                is_invalid  = { is_credentials_error }
                disabled    = { is_loading }
            />

            <TextInput
                label       = "Password"
                bind:value  = { password }
                error       = { password_error }
                disabled    = { is_loading }
                type        = "password"
            />
        </form-wrapper>
    </content-wrapper>

    <action-wrapper>
        <Button
            onclick = { checkCredentials }
            state   = { is_loading ? "loading" : can_continue ? "default" : "disabled" }
            class   = "snackbar-anchor"
        >
            Log in
        </Button>

        <Button
            emphasis = "brand"
            onclick  = { () => void navigation.goTo("/signup", true )}
        >
            Sign up
        </Button>
    </action-wrapper>

    {#if snackbar_message !== ""}
        <Snackbar
            action_type = "none"
            message     = { snackbar_message }
        />
    {/if}
</AppPage>



<style>
    :global(app-body.login)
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

        form-wrapper
        {
            display: flex;
            flex-direction: column;
            align-self: stretch;
        }
    }

    action-wrapper
    {
        display:        flex;
        flex-direction: column;
        gap:            var(--space-02);
    }

    :global(snack-bar)
    {
        bottom: calc(anchor(top) + 4px);
        left:   anchor(left);
        right:  anchor(right);
    }
</style>
