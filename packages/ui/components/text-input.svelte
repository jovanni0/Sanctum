<script lang="ts">
    import type { HTMLInputAttributes } from "svelte/elements"


    let {
        label,
        value = $bindable(),
        error,
        warning,
        is_invalid   = false,
        is_mandatory = false,
        ...rest
    }: Omit<HTMLInputAttributes, "value"> & {
        label:         string
        value:         string
        error?:        string | undefined
        warning?:      string | undefined
        is_invalid?:   boolean
        is_mandatory?: boolean
    } = $props()


    // an error wins over a warning; `is_invalid` marks the field red without a message of its own
    // (e.g. the username field when the message is shown under the password)
    const has_error   = $derived(is_invalid || (error !== undefined && error !== ""))
    const has_warning = $derived(!has_error && warning !== undefined && warning !== "")
    const message     = $derived(has_error ? (error ?? "") : has_warning ? (warning ?? "") : "")
</script>



<text-input>
    <fieldset
        class:error   = { has_error }
        class:warning = { has_warning }
    >
        <legend class:mandatory = { is_mandatory }>{ label }</legend>
        <input
            bind:value
            aria-invalid = { has_error ? "true" : undefined }
            { ...rest }
        >
    </fieldset>

    <p
        class         = "message"
        class:error   = { has_error }
        class:warning = { has_warning }
    >{ message }</p>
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

            &.warning
            {
                border-color: var(--border-warning-default, var(--text-warning-default));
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

        p.message
        {
            font:         var(--typography-caption);
            padding-left: var(--space-04);
            min-height:   1lh;

            &.error
            {
                color: var(--text-danger-default);
            }

            &.warning
            {
                color: var(--text-warning-default);
            }
        }
    }
</style>
