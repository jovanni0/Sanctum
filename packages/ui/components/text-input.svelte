<script lang="ts">
    import type { HTMLInputAttributes } from "svelte/elements"


    let {
        label,
        value = $bindable(),
        error,
        is_mandatory = false,
        ...rest
    }: Omit<HTMLInputAttributes, "value"> & {
        label:         string
        value:         string
        error?:        string | undefined
        is_mandatory?: boolean
    } = $props()
</script>



<text-input>
    <fieldset class:error>
        <legend class:mandatory = { is_mandatory }>{ label }</legend>
        <input
            bind:value
            { ...rest }
        >
    </fieldset>

    <p class = "error">{ error }</p>
</text-input>



<style>
    text-input
    {
        display:        flex;
        flex-direction: column;
        text-align:     start;
        align-self:     stretch;

        fieldset
        {
            all:           unset;
            flex:          none; /* so the grid expands */
            display:       grid;
            align-items:   center;
            box-sizing:    border-box;
            height:        calc(var(--size-control-md) + 6px);
            padding:       0 var(--space-04) 6px;
            border:        var(--border-width-default) solid var(--text-neutral-default);
            border-radius: var(--radius-surface);

            &:has(input:focus-visible),
            &:has(input[data-preview="focus"]) /* for dev preview of focus state */
            {
                border-width: var(--border-width-focus);
                border-color: var(--border-brand-default);
                padding:      0 calc(var(--space-04) - 1px) 5px;
            }

            &.error
            {
                border-color: var(--border-danger-default);
            }

            legend
            {
                font:        var(--typography-caption);
                line-height: 1;
                padding:     0 var(--space-01);
            }

            input
            {
                all:  unset;
                font: var(--typography-body-md);
            }
        }

        p.error
        {
            font:         var(--typography-caption);
            color:        var(--text-danger-default);
            padding-left: var(--space-04);
            min-height:   1lh;
        }
    }
</style>
