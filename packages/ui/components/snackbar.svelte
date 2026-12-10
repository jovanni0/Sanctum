<script lang="ts">
    import X          from "../icons/x.svelte"
    import Button     from "./button.svelte"
    import IconButton from "./icon-button.svelte"


    let {
        message,
        action_type,
        action_text,
        class: class_name,
        onclick,
    }: {
        message:      string
        action_type:  "none" | "text" | "dismiss"
        action_text?: string | undefined
        class?:       string
        onclick?:     (() => void) | undefined
    } = $props()
</script>



<snack-bar
    class:action-text    = { action_type === "text" }
    class:action-dismiss = { action_type === "dismiss" }
    class                = {[ class_name ]}
>
    <p class = "message">{ message }</p>

    {#if action_type === "text"}
        <Button
            size     = "sm"
            emphasis = "brand"
            class    = "text-action"
            onclick  = { onclick }
        >
            { action_text }
        </Button>
    {:else if action_type === "dismiss"}
        <IconButton
            size     = "sm"
            emphasis = "plain"
            class    = "dismiss"
        >
            <X />
        </IconButton>
    {/if}
</snack-bar>



<style>
    snack-bar
    {
        display:             flex;
        flex-direction:      row;
        align-items:         center;
        background-color:    var(--bg-surface-contrast);
        border-radius:       var(--radius-control);
        height:              var(--size-control-md);
        color:               var(--text-on-strong-subtle);
        padding:             var(--space-01-05) var(--space-04);
        box-sizing:          border-box;
        position:            fixed;
        position-anchor:     --snackbar-anchor;
        bottom:              anchor(top,   var(--space-04));
        left:                anchor(left,  var(--space-04));
        right:               anchor(right, var(--space-04));
        margin-bottom:       var(--space-01);
        position-visibility: always;

        &.action-text
        {
            padding: var(--space-01-05) 0 var(--space-01-05) var(--space-04);
        }

        &.action-dismiss
        {
            padding: var(--space-01-05) 10 var(--space-01-05) var(--space-04);
        }

        :global(button.text-action)
        {
            color: var(--text-on-strong-brand);
            font: var(--typography-body-sm);
        }

        :global(button.dismiss)
        {
            color: var(--text-on-strong-subtle);
        }

        p.message
        {
            flex: 1;
            font: var(--typography-body-sm);
            text-align: start;
        }
    }
</style>
