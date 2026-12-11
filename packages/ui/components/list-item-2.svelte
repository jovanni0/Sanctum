<script lang="ts">
    import type { Snippet }  from "svelte"
    import      ChevronRight from "../icons/chevron-right.svelte"
    import      { Ripple }   from "../ripple/ripple"
    import      { Feedback } from "../feedback"



    let {
        title,
        caption,
        emphasis = "plain",
        href,
        onclick,
        leadingSlot,
    }: {
        title:         string,
        caption?:      string | undefined
        emphasis?:     "plain" | "danger" | "muted"
        href?:         string | undefined
        onclick?:      (() => void) | undefined
        leadingSlot?: Snippet | undefined
    } = $props()


    const element     = $derived(href !== undefined ? "a" : onclick !== undefined ? "button" : "list-item")
    const has_caption = $derived(caption !== undefined && caption !== "")
    const has_action  = $derived(element !== "list-item")

    const feedback = Feedback.use()



    /**
     *  Triggers the feedback before calling the click function.
     */
    function handleClick(): void
    {
        if (!has_action)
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



<!-- svelte-ignore a11y_no_static_element_interactions -->
<svelte:element
    this              = { element }
    href              = { href }
    type              = { element === "button" ? "button" : undefined }
    class:has_caption = { has_caption }
    class:has_action  = { has_action }
    class             = {[ emphasis ]}
    onclick           = { handleClick }
    {@attach has_action ? Ripple.attach() : undefined}
>
    {#if leadingSlot !== undefined}
        <leading-slot>{@render leadingSlot()}</leading-slot>
    {/if}

    <p class = "title">{ title }</p>

    {#if has_caption}
        <p class = "caption">{ caption }</p>
    {/if}

    {#if has_action}
        <ChevronRight class = "chevron" />
    {/if}
</svelte:element>



<style>
    a,
    button,
    list-item
    {
        display:               grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        grid-template-areas:   "leading title   trailing"
                               "leading caption trailing";
        align-items:           center;
        align-content:         center;
        border-radius:         var(--radius-badge);
        background-color:      var(--bg-surface-raised);
        padding:               var(--space-04);
        min-height:            72px;
        box-sizing:            border-box;

        &.danger
        {
            color: var(--text-danger-default);
        }

        &.muted
        {
            p.title
            {
                color: var(--text-neutral-subtle);
            }

            p.caption
            {
                color: var(--text-neutral-faint);
            }
        }

        &:not(:has(> .caption))
        {
            grid-template-areas: "leading title trailing";
            min-height:          56px;
        }

        leading-slot
        {
            grid-area:     leading;
            padding-right: var(--space-04);
        }

        p.title
        {
            grid-area:   title;
            font:        var(--typography-body-md);
            font-weight: 500;
        }

        p.caption
        {
            grid-area:   caption;
            font:        var(--typography-body-sm);
            line-height: 1.1;
        }

        :global(svg.chevron)
        {
            grid-area:   trailing;
            margin-left: var(--space-02);
        }
    }
</style>
