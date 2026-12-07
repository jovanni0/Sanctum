<script lang="ts">
    import { Feedback } from "../feedback"
    import {Ripple}     from "../ripple/ripple"
    import ChevronRight from "../icons/chevron-right.svelte"


    let {
        value,
        caption,
        class: class_name,
        onclick,
    }: {
        value:    string
        caption:  string
        class?:   string
        onclick?: () => void
    } = $props()


    const feedback = Feedback.use()



    /**
     *  Triggers the feedback before calling the click function.
     */
    function handleClick(): void
    {
        feedback("press")
        onclick?.()
    }
</script>



<button
    class   = {[ class_name ]}
    onclick = { handleClick }
    {@attach Ripple.attach()}
>
    <p class = "value">{ value }</p>
    <p class = "caption">{ caption }</p>
    <ChevronRight class = "chevron" />
</button>



<style>
    button
    {
        display:               grid;
        grid-template-columns: 1fr auto;
        grid-template-rows:    1fr auto;
        border-bottom:         var(--border-width-default) solid var(--border-neutral-default);
        padding:               var(--space-03) var(--space-02);
        text-align:            start;
        flex-shrink:           0;

        p.value
        {
            grid-row: 1;
            grid-column: 1;
            font: var(--typography-body-md);
            color: var(--text-neutral-default);
        }

        p.caption
        {
            grid-row: 2;
            grid-column: 1;
            font: var(--typography-caption);
            color: var(--text-neutral-subtle);
        }

        :global(svg.chevron)
        {
            grid-column: 2;
            grid-row: span 2;
            align-self: center;
        }
    }
</style>
