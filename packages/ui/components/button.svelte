<script lang="ts">
    import type { Snippet }   from "svelte"
    import      LoadingCircle from "../icons/loader-circle.svelte"
    import      { Feedback }  from "../feedback"
    import      { Ripple }    from "../ripple/ripple"



    let {
        emphasis = "filled",
        size     = "md",
        state    = "default",
        href,
        class: class_name,
        onclick,
        children,
    }: {
        emphasis?: "filled" | "brand" | "danger"
        size?:     "md" | "sm"
        state?:    "default" | "loading" | "disabled"
        href?:     string
        class?:    string | undefined
        onclick?:  (() => void) | undefined
        children?: Snippet
    } = $props()


    const element     = $derived(href !== undefined ? "a" : "button")
    const type        = $derived(element === "button" ? "button" : undefined)
    const role        = $derived(element === "button" ? "button" : "link")
    const is_disabled = $derived(element === "button" && state !== "default")
    const link        = $derived(element === "a" && state === "default" ? href : undefined)

    const feedback = Feedback.use()



    /**
     *  Triggers the feedback before calling the click function.
     */
    function handleClick(): void
    {
        if (state !== "default")
        {
            return
        }

        feedback("press")

        if (element === "button")
        {
            onclick?.()
        }
    }
</script>



<svelte:element
    this          = { element }
    type          = { type }
    role          = { role }
    aria-busy     = { state === "loading" }
    aria-disabled = { is_disabled }
    disabled      = { is_disabled }
    class         = {[ emphasis, size, state, class_name ]}
    href          = { link }
    onclick       = { handleClick }
    {@attach Ripple.attach()}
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

        content-wrapper
        {
            &.loading
            {
                display:    block;
                visibility: hidden;
            }
        }

        :global(svg.loading-circle)
        {
            position:  absolute;
            animation: spin 1.2s linear infinite;
        }

        &.disabled,
        &.loading
        {
            cursor: default;
        }

        /* EMPHASIS */
        &.filled
        {
            background-color: var(--bg-brand-strong);
            color:            var(--text-on-strong-default);

            &.default:active
            {
                background-color: var(--bg-brand-strong-pressed);
            }

            &.disabled
            {
                cursor:           default;
                background-color: var(--bg-brand-disabled);
            }
        }

        &.brand
        {
            background-color: transparent;
            color:            var(--text-brand-default);

            &.default:active
            {
                background-color: var(--bg-neutral-subtle);
            }

            &.disabled
            {
                cursor: default;
                color:  var(--text-brand-disabled);
            }
        }

        &.danger
        {
            background-color: var(--bg-danger-strong);
            color:            var(--text-on-strong-default);

            &.default:active
            {
                background-color: var(--bg-danger-strong);
            }

            &.disabled
            {
                cursor:           default;
                background-color: var(--bg-danger-default);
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
