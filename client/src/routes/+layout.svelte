<script lang="ts">
	import type { LayoutProps }     from "./$types"
    import      { account_sync }    from "#lib/composition-root.ts"
    import      { session_manager } from "#lib/composition-root.ts"
    import      { snackbar_queue }  from "#lib/composition-root.ts"
    import      { afterNavigate }   from "$app/navigation"
    import      { page }            from "$app/state"
    import      { guardRedirect }   from "#lib/core/session/session-guard.ts"
    import      { SessionGuard }    from "#lib/core/session/session-guard.ts"
    import      { Dev }             from "#lib/dev/dev.ts"
    import      { navigation }      from "#lib/composition-root.ts"
    import      { onMount }         from "svelte"
    import      { App as CapApp }   from "@capacitor/app"
    import      { Feedback }        from "@sanctum/ui/feedback.ts"
    import      { NativeFeedback }  from "#lib/core/feedback/native-feedback.ts"
	import      favicon             from "#lib/assets/favicon.svg"
    import      Snackbar            from "@sanctum/ui/components/snackbar.svelte"
    import      "@sanctum/ui/styles/index.css"



	let { children }: LayoutProps = $props()

    const access = $derived(SessionGuard.access(session_manager))



    /**
     *  Register navigation handler.
     */
    afterNavigate(event => { navigation.onNavigated(event) })


    /**
     *  Register feedback handlers for buttons.
     */
    Feedback.provide(kind =>
    {
        switch (kind)
        {
            case "press":   void NativeFeedback.press();             break
            case "confirm": void NativeFeedback.haptic("confirm");   break
            case "reject":  void NativeFeedback.haptic("reject");    break
        }
    })


    /**
     *  If the session is not authenticated, navigate to authentication flow.
     */
    $effect(() =>
    {
        // gallery scenarios run on a fake session: changes to the real one (e.g. logging in another tab)
        // must not navigate them away
        if (Dev.isScenario(page.url))
        {
            return
        }

        const target = guardRedirect(page.route.id, access, "session-change")

        if (target !== null)
        {
            void navigation.resetTo(target)
        }
    })


    /**
     *  Register the handler for the native back button/gesture.
     */
    onMount(() =>
    {
        const listener = CapApp.addListener("backButton", () => void navigation.onNativeBack())

        return () => void listener.then(handle => handle.remove())
    })


    /**
     *  Register handler for refreshing the account data.
     */
    onMount(() =>
    {
        void account_sync.refresh()

        CapApp.addListener("resume", () => void account_sync.refresh())
    })
</script>



<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

{#if snackbar_queue.message !== null}
    {@const item = snackbar_queue.message}
    <Snackbar
        action_type = { item.action }
        message     = { item.message }
        action_text = { item.action === "text" ? item.action_text : undefined }
        onclick     = { item.action !== "none" ? item.onAction : undefined }
    />
{/if}
