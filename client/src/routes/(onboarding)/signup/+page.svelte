<script lang="ts">
    import type { PageProps }   from "./$types"
    import type { SignupStatus} from "#lib/features/authentication/signup-manager.svelte.ts"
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

    const manager         = $derived(data.checker)
    const server_name     = $derived(data.server.name)
    const session_manager = $derived(data.session)
    const is_gallery      = $derived(data.is_gallery)

    let invite_code:  string = $state("")
    let display_name: string = $state("")
    let username:     string = $state("")
    let password:     string = $state("")

    const invite_error          = $derived(inviteErrorMessage(manager.status))
    const display_name_error    = $derived(displayNameErrorMessage(manager.status))
    const username_error        = $derived(usernameErrorMessage(manager.status))
    const password_error        = $derived(passwordErrorMessage(manager.status))
    const snackbar_message      = $derived(statusToSnackbar(manager.status, server_name))
    const is_loading            = $derived(manager.status.kind === "checking")
    const can_continue          = $derived(invite_code !== "" && display_name.trim() !== "" && username !== "" && password !== "")



    /**
     *  Converts the `SignupStatus` to an error message to be displayed under the invite field.
     */
    function inviteErrorMessage(status: SignupStatus): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.invite_error)
            {
                case "too-short":         return "Too short: invite codes have 8 characters."
                case "too-long":          return "Too long: invite codes have 8 characters."
                case "invalid-character": return "Use only letters and digits (no I, L, O, U)."
                case "none":              return ""
            }
        }

        if (status.kind === "invite-invalid")
        {
            return "This invite is expired, used, or doesn't exist."
        }

        return ""
    }


    /**
     *  Converts the `SignupStatus` to an error message to be displayed under the display name field.
     */
    function displayNameErrorMessage(status: SignupStatus): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.display_name_error)
            {
                case "empty":             return "Enter the name others will see."
                case "too-long":          return "Use at most 32 characters."
                case "illegal-character": return "Don't use control characters."
                case "none":              return ""
            }
        }

        if (status.kind === "display-name-invalid") return "The server doesn't accept this name."

        return ""
    }


    /**
     *  Converts the `SignupStatus` to an error message to be displayed under the username field.
     */
    function usernameErrorMessage(status: SignupStatus): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.username_error)
            {
                case "too-short":         return "Use at least 3 characters."
                case "too-long":          return "Use at most 32 characters."
                case "illegal-character": return "Use only lowercase letters, digits and _"
                case "none":              return ""
            }
        }

        if (status.kind === "username-taken")   return "This username is already taken."
        if (status.kind === "username-invalid") return "The server doesn't accept this username."

        return ""
    }


    /**
     *  Converts the `SignupStatus` to an error message to be displayed under the password field.
     */
    function passwordErrorMessage(status: SignupStatus): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.password_error)
            {
                case "too-short":         return "Use at least 8 characters."
                case "too-long":          return "Use at most 128 characters."
                case "none":              return ""
            }
        }

        if (status.kind === "password-invalid")
        {
            return "The server doesn't accept this password."
        }

        return ""
    }


    /**
     *  Converts the `SignupStatus` to a snackbar message: problems that editing the fields can't fix.
     */
    function statusToSnackbar(status: SignupStatus, server: string): string
    {
        switch (status.kind)
        {
            case "no-internet": return "You're offline. Connect to a network to sign up."
            case "unreachable": return `Can't reach ${server}. Is it running and on your network?`
            case "timeout":     return `${server} isn't responding. Try again in a moment.`
            case "error":       return "Something went wrong. Try again."

            case "idle":
            case "checking":
            case "success":
            case "invalid-credentials":
            case "invite-invalid":
            case "username-invalid":
            case "display-name-invalid":
            case "password-invalid":
            case "username-taken":      return ""
        }
    }


    /**
     *  Validates credentials and navigates away.
     */
    async function checkCredentials(): Promise<void>
    {
        await manager.check(invite_code, username, display_name, password)

        if (!is_gallery && manager.status.kind === "success")
        {
            await session_manager.signIn(manager.status.token, manager.status.account)
        }
    }


    /**
     *  DEV RULE: after a successful login navigate away.
     */
    $effect(() =>
    {
        if (is_gallery && manager.status.kind === "success")
        {
            Dev.showPopover(`Signed up as ${manager.status.account.display_name} (@${manager.status.account.username}), ${manager.status.account.role}`)
        }
    })


    /**
     *  DEV RULE: trigger action based on search parameter.
     */
    onMount(() =>
    {
        if (is_gallery)
        {
            const params              = new URLSearchParams(location.search)
            const preset_invite       = params.get("invite")
            const preset_display_name = params.get("display_name")
            const preset_username     = params.get("username")
            const preset_password     = params.get("password")

            if (preset_invite !== null)       invite_code  = preset_invite
            if (preset_display_name !== null) display_name = preset_display_name
            if (preset_username !== null)     username     = preset_username
            if (preset_password !== null)     password     = preset_password
            if (params.has("submit"))     void checkCredentials()
        }
    })
</script>



<AppPage class = "signup">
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
        <h1 class = "title"  >Sign up</h1>
        <p  class = "caption">Ask the server admin for an access code.</p>

        <form-wrapper>
            <TextInput
                label       = "Invite code"
                bind:value  = { invite_code }
                error       = { invite_error }
                disabled    = { is_loading }
            />
            <TextInput
                label        = "Display name"
                bind:value   = { display_name }
                error        = { display_name_error }
                disabled     = { is_loading }
                autocomplete = "name"
            />
            <!-- usernames are lowercase: lowercase as the user types instead of rejecting capitals -->
            <TextInput
                label          = "Username"
                bind:value     = { () => username, (value: string) => { username = value.toLowerCase() } }
                error          = { username_error }
                disabled       = { is_loading }
                autocomplete   = "username"
                autocapitalize = "off"
                spellcheck     = { false }
            />
            <TextInput
                label        = "Password"
                type         = "password"
                bind:value   = { password }
                error        = { password_error }
                disabled     = { is_loading }
                autocomplete = "new-password"
            />
        </form-wrapper>
    </content-wrapper>

    <action-wrapper>
        <Button
            onclick = { checkCredentials }
            state   = { is_loading ? "loading" : can_continue ? "default" : "disabled" }
            class   = "snackbar-anchor"
        >
            Sign up
        </Button>

        <Button
            emphasis = "brand"
            onclick  = { () => void navigation.goTo("/login", true )}
        >
            Log in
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
    :global(app-body.signup)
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
