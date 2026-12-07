<script lang="ts">
    import type { Snippet }               from "svelte"
    import      { NotAuthenticatedError } from "#lib/core/session/session.ts"



    let {
        children
    }: {
        children: Snippet
    } = $props()



    function handleError(error: unknown): void
    {
        if (!(error instanceof NotAuthenticatedError))
        {
            console.error(error)
        }
    }
</script>



<svelte:boundary
    onerror = { (error) => { handleError(error) } }
>
    {@render children()}

    {#snippet failed()}
        <!-- signed out mid-page: render nothing; the session guard is already navigating away -->
    {/snippet}
</svelte:boundary>
