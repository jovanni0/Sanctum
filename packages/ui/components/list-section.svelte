<script lang="ts">
    import type { Snippet } from "svelte"

    let {
        label,
        children,
    }: {
        label?: string | undefined
        children?: Snippet
    } = $props()
</script>



<list-section>
    {#if label !== undefined}
        <h2 class = "section-label">{ label }</h2>
    {/if}

    <contents-list>{@render children?.()}</contents-list>
</list-section>



<style>
    list-section
    {
        display:        flex;
        flex-direction: column;
        gap:            var(--space-02);
        padding:        var(--space-03) 0;

        h2.section-label
        {
            padding: 0 var(--space-02);
            font:    var(--typography-body-sm);
            color:   var(--text-accent-default);
        }

        contents-list
        {
            display:        flex;
            flex-direction: column;
            gap:            var(--space-00-05);
            border-radius:  12px;
            overflow:       hidden;
        }
    }
</style>
