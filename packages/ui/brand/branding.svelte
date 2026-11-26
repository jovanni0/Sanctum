<script lang="ts">
    import Logo from "./logo.svelte"


    let {
        class: class_name
    }: {
        class?: string
    } = $props()
</script>



<branding-wrapper class = {[ class_name ]}>
    <Logo size = { 80 } />
    <p class = "brand">Sanctum</p>
    <p class = "tagline">Your library. Your rules.</p>
</branding-wrapper>



<style>
    branding-wrapper
    {
        display: grid;
        grid-template-columns: auto 1fr;
        grid-template-rows: 1fr auto;

        column-gap: var(--space-02);
    }


    branding-wrapper > :global(svg)
    {
        grid-row: span 2;
        align-self: center;
    }


    p.brand
    {
        font: var(--typography-display-lg);
        font-family: "Lora";
    }


    p.tagline
    {
        font: var(--typography-heading-sm);
        font-family: "Lora";
        font-weight: 400;
    }
</style>
