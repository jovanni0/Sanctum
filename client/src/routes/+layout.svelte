<script lang="ts">
	import type { LayoutProps } from "./$types"
	import      favicon         from "#lib/assets/favicon.svg"
    import      "@sanctum/ui/styles/index.css"
    import {session_manager} from "#lib/composition-root.ts";
    import {goto} from "$app/navigation";
    import {page} from "$app/state";


	let { children }: LayoutProps = $props()


    /**
     *  If the session is not authenticated, navigate outside the app proper
     */
    $effect(() =>
    {
        const is_dev         = page.route.id?.includes("dev") ?? false
        const is_onboarding  = page.route.id?.includes("onboarding") ?? false
        const session_status = session_manager.current.kind

        if (is_dev) return

        if (is_onboarding && session_status === "authenticated")
        {
            goto("/", { replace: true })
        }
        else if (!is_onboarding)
        {
            switch (session_status)
            {
                case "connected": goto("/login", { replace: true }); return
                case "none":      goto("/welcome", { replace: true }); return
            }
        }
    })
</script>



<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
