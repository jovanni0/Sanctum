<script lang="ts">
    import ArrowLeft  from "../icons/arrow-left.svelte"
    import IconButton from "./icon-button.svelte"


    let {
        title,
        onclick,
    }: {
        title:    string
        onclick?: () => void
    } = $props()
</script>



<app-topbar>
    {#if onclick !== undefined}
        <IconButton
            emphasis = "plain"
            onclick  = { onclick }
        >
            <ArrowLeft />
        </IconButton>
    {/if}

    <h1 class = "topbar-title">{ title }</h1>
</app-topbar>




<style>
    app-topbar
    {
        display:               grid;
        grid-template-columns: 1fr auto 1fr;
        grid-template-areas:   "leading title trailing";
        align-items:           center;
        gap:                   var(--space-04);
        padding:               var(--space-01) var(--space-04);

        h1.topbar-title
        {
            font:          var(--typography-heading-sm);
            white-space:   nowrap;
            overflow:      hidden;
            text-overflow: ellipsis;
            grid-area:     title;
        }
    }
</style>
