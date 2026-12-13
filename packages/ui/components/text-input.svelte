<script lang="ts">
    import type { HTMLInputAttributes } from "svelte/elements"
    import      IconButton              from "./icon-button.svelte"
    import      Eye                     from "../icons/eye.svelte"
    import      EyeClosed               from "../icons/eye-closed.svelte"



    let {
        value = $bindable(),
        type  = "text",
        label,
        error,
        warning,
        caption,
        character_count,
        max_characters,
        is_invalid   = false,
        is_mandatory = false,
        ...rest
    }: Omit<HTMLInputAttributes, "value"> & {
        label:            string
        value:            string
        error?:           string | undefined
        warning?:         string | undefined
        caption?:         string | undefined
        character_count?: number | undefined
        max_characters?:  number | undefined
        is_invalid?:      boolean
        is_mandatory?:    boolean
    } = $props()


    const id         = $props.id()
    const label_id   = `${ id }-label`
    const message_id = `${ id }-message`

    let is_revealed = $state(false)

    // an error wins over a warning; `is_invalid` marks the field red without a message of its own
    // (e.g. the username field when the message is shown under the password)
    const has_error   = $derived(is_invalid || (error !== undefined && error !== ""))
    const has_warning = $derived(!has_error && warning !== undefined && warning !== "")
    const has_caption = $derived(!has_warning && caption !== undefined && caption !== "")
    const message     = $derived(has_error ? (error ?? "") : has_warning ? (warning ?? "") : has_caption ? (caption ?? "") : "")
    const is_password = $derived(type === "password")
    const input_type  = $derived(is_password && is_revealed ? "text" : type)
    const has_counter = $derived(character_count !== undefined && max_characters !== undefined)
    const is_over     = $derived(has_counter && (character_count ?? 0) > (max_characters ?? 0))
</script>



<text-input>
    <fieldset
        class:error   = { has_error }
        class:warning = { has_warning }
    >
        <legend
            id              = { label_id }
            class:mandatory = { is_mandatory }
        >
            { label }
        </legend>

        <input
            bind:value
            aria-labelledby   = { label_id }
            aria-describedby  = { message !== "" ? message_id : undefined }
            aria-errormessage = { has_error ? message_id : undefined }
            aria-invalid      = { has_error ? "true" : undefined }
            type              = { input_type }
            autocorrect       = { is_password ? "off"   : rest.autocorrect }
            autocapitalize    = { is_password ? "off"   : rest.autocapitalize }
            spellcheck        = { is_password ? false   : rest.spellcheck }
            { ...rest }
        >

        {#if is_password}
            <!-- `mousedown` is what moves focus: cancelling it keeps the keyboard as it was -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <trailing-elements onmousedown = { (event: MouseEvent) => { event.preventDefault() } }>
                <IconButton
                    emphasis = "plain"
                    onclick  = { () => { is_revealed = !is_revealed } }
                >
                    {#if !is_revealed}
                        <Eye />
                    {:else}
                        <EyeClosed />
                    {/if}
                </IconButton>
            </trailing-elements>
        {/if}
    </fieldset>

    <field-footer>
        <p
            id            = { message_id }
            class         = "message"
            class:error   = { has_error }
            class:warning = { has_warning }
            class:caption = { has_caption }
        >{ message }</p>

        {#if has_counter}
            <p
                class       = "counter"
                class:error = { is_over }
            >
                { character_count }/{ max_characters }
            </p>
        {/if}
    </field-footer>
</text-input>



<style>
    text-input
    {
        display:        flex;
        flex-direction: column;
        text-align:     start;
        align-self:     stretch;

        /*
         *  Layout of the field (54px tall with the legend):
         *  - the legend straddles the top border; the content box starts below it, and the bottom padding mirrors
         *    the half of the legend that sits under the border, so the content is centered between the two borders
         *  - the focus border is 1px thicker: the padding shrinks by 1px on the same sides, so nothing moves
         *  - with a trailing button the right padding is ~0, so the button's 48px target reaches the border
         */
        fieldset
        {
            all:                   unset;
            flex:                  none; /* so the grid expands */
            display:               grid;
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-rows:    minmax(0, 1fr); /* the row keeps the content height; a taller button overflows evenly */
            align-items:           center;
            box-sizing:            border-box;
            height:                calc(var(--size-control-md) + 6px);
            padding:               0 var(--space-04) 6px;
            border:                var(--border-width-default) solid var(--text-neutral-default);
            border-radius:         var(--radius-surface);

            &:has(> trailing-elements)
            {
                padding-right: 1px;
            }

            &:has(input:focus-visible),
            &:has(input[data-preview="focus"]) /* for dev preview of focus state */
            {
                border-width: var(--border-width-focus);
                padding:      0 calc(var(--space-04) - 1px) 5px;

                &:has(> trailing-elements)
                {
                    padding-right: 0;
                }

                &:not(.error, .warning)
                {
                    border-color: var(--border-brand-default);
                }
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
                font:         var(--typography-caption);
                line-height:  1;
                padding:      0 var(--space-01);
                margin-left:  calc(-1 * var(--space-01)); /* the label text lines up with the input text */
            }

            input
            {
                all:        unset;
                align-self: stretch; /* the whole field height is tappable, not just the text line */
                min-width:  0;
                font:       var(--typography-body-md);
            }

            trailing-elements
            {
                display:        flex;
                flex-direction: row;

                /* 48px touch target, 40px pressed circle: the ripple stays clear of the field border */
                :global(button)
                {
                    border:          4px solid transparent;
                    background-clip: padding-box;
                }
            }
        }

        field-footer
        {
            display:               grid;
            grid-template-columns: minmax(0, 1fr) auto;
            column-gap:            var(--space-04);
            padding:               0 var(--space-04);
            font:                  var(--typography-caption);
            min-height:            1lh;

            p.counter
            {
                color:                var(--text-neutral-subtle);
                font-variant-numeric: tabular-nums;
            }

            p.message
            {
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
    }
</style>
