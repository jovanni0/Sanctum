<script lang="ts">
	import type { LayoutProps }     from "./$types"
    import      { session_manager } from "#lib/composition-root.ts";
    import      { goto }            from "$app/navigation";
    import      { page }            from "$app/state";
    import      { guardRedirect }   from "#lib/core/session/session-guard.ts";
    import      { Dev }             from "#lib/dev/dev.ts"
	import      favicon             from "#lib/assets/favicon.svg"
    import      "@sanctum/ui/styles/index.css"



	let { children }: LayoutProps = $props()



    /**
     *  If the session is not authenticated, navigate to authentication flow.
     */
    $effect(() =>
    {
        // gallery scenarios run on a fake session: changes to the real one (e.g. logging in in another tab)
        // must not navigate them away
        if (Dev.isScenario(page.url))
        {
            return
        }

        const target = guardRedirect(page.route.id, session_manager.current.kind, "session-change")

        if (target !== null)
        {
            void goto(target, { replace: true })
        }
    })
</script>



<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
