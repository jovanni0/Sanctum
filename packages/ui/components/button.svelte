<script lang="ts">
    import type { Snippet }   from "svelte"
    import      LoadingCircle from "../icons/loader-circle.svelte"


    let {
        emphasis,
        size,
        state,
        href,
        class: class_name,
        onClick,
        children,
    }: {
        emphasis:  "filled" | "brand"
        size:      "md" | "sm"
        state:     "default" | "loading" | "disabled"
        href?:     string
        class?:    string
        onClick?:  () => void
        children?: Snippet
    } = $props()


    const type = $derived(href ? "a" : "button")
</script>



<svelte:element
    this      = { type }
    role      = { type === "a" ? "link" : "button" }
    disabled  = { state === "disabled" }
    aria-busy = { state === "loading" }
    class     = {[ emphasis, size, class_name ]}
    href      = { type === "a" ? href : undefined }
    onclick   = { type === "button" ? onClick : undefined }
>
    {@render children?.()}

    {#if state == "loading"}
        <LoadingCircle class = "loading-circle"/>
    {/if}
</svelte:element>



<style>
    button,
    a
    {
        display:         flex;
        align-items:     center;
        justify-content: center;
        text-align:      center;
        user-select:     none;
        cursor:          pointer;
        border-radius:   var(--radius-pill);
        font:            var(--typography-body-md);

        /* EMPHASIS */
        &.filled
        {
            background-color: var(--bg-brand-strong);
            color:            var(--text-on-strong-default);

            &:active
            {
                background-color: var(--bg-brand-strong-pressed);
            }

            &:disabled
            {
                background-color: var(--bg-brand-disabled);
            }
        }

        &.brand
        {
            background-color: transparent;
            color:            var(--text-brand-default);

            &:active
            {
                background-color: var(--bg-neutral-subtle);
            }

            &:disabled
            {
                color: var(--text-brand-disabled);
            }
        }

        /* SIZE */
        &.md
        {
            min-height: 48px;
            padding:    0 var(--space-08);
        }

        &.sm
        {
            min-height: 36px;
            padding:    0 var(--space-04);
        }
    }
</style>
