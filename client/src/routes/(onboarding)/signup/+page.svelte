<script lang="ts">
    import type { PageProps }   from "./$types"
    import type { SignupStatus} from "#lib/features/authentication/signup-manager.svelte.ts"
    import      { onMount }     from "svelte"
    import      { Dev }         from "#lib/dev/dev.ts"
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

    let invite_code: string = $state("")
    let username:    string = $state("")
    let password:    string = $state("")

    const invite_error          = $derived(inviteErrorMessage(manager.status))
    const username_error        = $derived(usernameErrorMessage(manager.status))
    const password_error        = $derived(passwordErrorMessage(manager.status))
    const is_loading            = $derived(manager.status.kind === "checking")
    const is_offline            = $derived(manager.status.kind === "no-internet")
    const is_server_unreachable = $derived(manager.status.kind === "unreachable")
    const can_continue          = $derived(invite_code && username && password)



    /**
     *  Converts the `SignupStatus` to an error message to be displayed under the invite field.
     */
    function inviteErrorMessage(status: SignupStatus): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.invite_error)
            {
                case "too-long":
                case "too-short":         return "Invite code has to be exactly 8 characters long."
                case "invalid-character": return "Invite contains an illegal character."
            }
        }

        if (status.kind === "invite-invalid")
        {
            return "Invite code is wrong or expired."
        }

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
                case "illegal-character": return "That username contains an illegal character."
                case "too-long":          return "Username needs to be at most 32 characters."
                case "too-short":         return "Username needs to be at least 3 characters."
            }
        }

        switch (status.kind)
        {
            case "username-invalid": return "That username is not valid."
            case "username-taken":   return "That username is taken."
        }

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
                case "too-long":          return "Password needs to be at most 128 characters."
                case "too-short":         return "Password needs to be at least 8 characters."
            }
        }

        if (status.kind === "password-invalid")
        {
            return "That password is not valid."
        }

        return ""
    }


    /**
     *  Validates credentials and navigates away.
     */
    async function checkCredentials()
    {
        await manager.check(invite_code, username, password)

        console.log(manager.status)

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
            Dev.showPopover(`Signed up as ${manager.status.account.username}, ${manager.status.account.role}`)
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
            const preset_invite   = params.get("invite")
            const preset_username = params.get("username")
            const preset_password = params.get("password")

            if (preset_invite !== null)   invite_code = preset_invite
            if (preset_username !== null) username = preset_username
            if (preset_password !== null) password = preset_password
            if (params.has("submit"))     void checkCredentials()
        }
    })
</script>



<AppPage>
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
                label       = "Username"
                bind:value  = { username }
                error       = { username_error }
                disabled    = { is_loading }
            />
            <TextInput
                label       = "Password"
                bind:value  = { password }
                error       = { password_error }
                disabled    = { is_loading }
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
            href     = "/login"
        >
            Log in
        </Button>
    </action-wrapper>

    {#if is_server_unreachable || is_offline}
        <Snackbar
            action_type = "none"
            message     = { is_offline ? "You're offline." : is_server_unreachable ? "Can't connect. Check the server address." : "Something went wrong" }
        />
    {/if}
</AppPage>



<style>
    :global(app-body)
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
