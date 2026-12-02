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


    const onBack = $derived(onclick ? onclick : () => history.back())
</script>



<app-topbar>
    <IconButton
        emphasis = "plain"
        onclick  = { onBack }
    >
        <ArrowLeft />
    </IconButton>

    <h1 class = "topbar-title">{ title }</h1>
</app-topbar>




<style>
    app-topbar
    {
        display:               grid;
        grid-template-columns: 1fr auto 1fr;
        align-items:           center;
        gap:                   var(--space-04);
        padding:               var(--space-01) var(--space-04);

        h1.topbar-title
        {
            font:          var(--typography-heading-sm);
            white-space:   nowrap;
            overflow:      hidden;
            text-overflow: ellipsis;
        }
    }
</style>
