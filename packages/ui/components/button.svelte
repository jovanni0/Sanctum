<script lang="ts">
    import type { Snippet }   from "svelte"
    import      LoadingCircle from "../icons/loader-circle.svelte"


    let {
        emphasis = "filled",
        size     = "md",
        state    = "default",
        href,
        class: class_name,
        onclick,
        children,
    }: {
        emphasis?: "filled" | "brand"
        size?:     "md" | "sm"
        state?:    "default" | "loading" | "disabled"
        href?:     string
        class?:    string | undefined
        onclick?:  () => void
        children?: Snippet
    } = $props()


    const element  = $derived(href ? "a" : "button")
    const type     = $derived(element === "button" ? "button" : undefined)
    const disabled = $derived(element === "button" && state !== "default")
    const link     = $derived(element === "a" && state === "default" ? href : undefined)
    const onClick  = $derived(element === "button" ? onclick : undefined)
</script>



<svelte:element
    this          = { element }
    type          = { type }
    aria-busy     = { state === "loading" }
    aria-disabled = { disabled }
    disabled      = { disabled }
    class         = {[ emphasis, size, class_name ]}
    href          = { link }
    onclick       = { onClick }
>
    <content-wrapper class:loading = { state === "loading" }>
        {@render children?.()}
    </content-wrapper>

    {#if state == "loading"}
        <LoadingCircle class = "loading-circle"/>
    {/if}
</svelte:element>



<style>
    button,
    a
    {
        position:        relative;
        display:         flex;
        align-items:     center;
        justify-content: center;
        text-align:      center;
        user-select:     none;
        cursor:          pointer;
        border-radius:   var(--radius-pill);
        font:            var(--typography-label-md);

        content-wrapper.loading
        {
            display:    block;
            visibility: hidden;
        }

        :global(svg.loading-circle)
        {
            position: absolute;
            animation: spin 1.2s linear infinite;
        }

        /* EMPHASIS */
        &.filled
        {
            background-color: var(--bg-brand-strong);
            color:            var(--text-on-strong-default);

            &:active:not(:disabled, [aria-disabled="true"])
            {
                background-color: var(--bg-brand-strong-pressed);
            }

            &:disabled,
            &[aria-disabled="true"]
            {
                cursor:           default;
                background-color: var(--bg-brand-disabled);
            }
        }

        &.brand
        {
            background-color: transparent;
            color:            var(--text-brand-default);

            &:active:not(:disabled, [aria-disabled="true"])
            {
                background-color: var(--bg-neutral-subtle);
            }

            &:disabled,
            &[aria-disabled="true"]
            {
                cursor: default;
                color:  var(--text-brand-disabled);
            }
        }

        /* SIZE */
        &.md
        {
            min-height: var(--size-control-md);
            padding:    0 var(--space-08);
        }

        &.sm
        {
            min-height: var(--size-control-sm);
            padding:    0 var(--space-04);
        }
    }

    @keyframes spin
    {
        to
        {
            transform: rotate(360deg);
        }
    }
</style>
