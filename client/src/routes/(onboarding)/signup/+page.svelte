<script lang="ts">
    import type { PageProps }          from "./$types";
    import      AppPage                from "#lib/components/app-page.svelte"
    import      Button                 from "@sanctum/ui/components/button.svelte"
    import      Logo                   from "@sanctum/ui/brand/logo.svelte"
    import      TextInput              from "@sanctum/ui/components/text-input.svelte"
    import      Snackbar               from "@sanctum/ui/components/snackbar.svelte";
    import {onMount} from "svelte";
    import {dev} from "$app/env";
    import {goto} from "$app/navigation";
    import type {CredentialsCheck} from "#lib/signup/credentials-checker.svelte.ts";
    import Topbar from "@sanctum/ui/components/topbar.svelte";



    let { data }: PageProps = $props()

    const checker         = $derived(data.checker)
    const server_name     = $derived(data.server.name)
    const session_manager = $derived(data.session)

    let invite_code: string = $state("")
    let username:    string = $state("")
    let password:    string = $state("")

    const invite_error          = $derived(inviteErrorMessage(checker.status))
    const username_error        = $derived(usernameErrorMessage(checker.status))
    const password_error        = $derived(passwordErrorMessage(checker.status))
    const is_loading            = $derived(checker.status.kind === "checking")
    const is_offline            = $derived(checker.status.kind === "no-internet")
    const is_server_unreachable = $derived(checker.status.kind === "unreachable")
    const can_continue          = $derived(invite_code && username && password)



    function inviteErrorMessage(status: CredentialsCheck): string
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


    function usernameErrorMessage(status: CredentialsCheck): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.username_error)
            {
                case "ILLEGAL_CHARACTER": return "That username contains an illegal character."
                case "TOO_LONG":          return "Username needs to be at most 32 characters."
                case "TOO_SHORT":         return "Username needs to be at least 3 characters."
            }
        }

        if (status.kind === "username-invalid")
        {
            return "That username is not valid."
        }

        return ""
    }


    function passwordErrorMessage(status: CredentialsCheck): string
    {
        if (status.kind === "invalid-credentials")
        {
            switch (status.password_error)
            {
                case "TOO_LONG":          return "Password needs to be at most 128 characters."
                case "TOO_SHORT":         return "Password needs to be at least 8 characters."
            }
        }

        if (status.kind === "password-invalid")
        {
            return "That password is not valid."
        }

        return ""
    }


    async function checkCredentials()
    {
        await checker.check(invite_code, username, password)

        console.log(checker.status)

        if (checker.status.kind === "success")
        {
            await session_manager.signIn(checker.status.token, checker.status.account)
            await goto("/")
        }
    }


    onMount(() =>
    {
        if (dev)
        {
            const params          = new URLSearchParams(location.search)
            const preset_invite   = params.get("invite")
            const preset_username = params.get("username")
            const preset_password = params.get("password")

            if (preset_invite !== null)
            {
                invite_code = preset_invite
            }

            if (preset_username !== null)
            {
                username = preset_username
            }

            if (preset_password !== null)
            {
                password = preset_password
            }

            if (params.has("submit"))
            {
                void checkCredentials()
            }
        }
    })
</script>



<AppPage>
    {#snippet header()}
        <Topbar title = { server_name } />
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
