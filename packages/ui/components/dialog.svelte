<script lang="ts">
    import type { Snippet } from "svelte"
    import      Button      from "./button.svelte"



    let {
        title,
        message,
        primary_action_text,
        secondary_action_text,
        class: class_name,
        primaryAction,
        secondaryAction,
        children,
    }: {
        title:                 string
        message:               string
        primary_action_text:   string
        secondary_action_text: string
        class?:                string | undefined
        primaryAction:         () => void
        secondaryAction:       () => void
        children?:             Snippet | undefined
    } = $props()


    const id = $props.id()



    /**
     *  Opens the dialog as a modal when it mounts, closes it when it unmounts: the parent's `{#if}` decides.
     */
    function openModal(dialog: HTMLDialogElement): () => void
    {
        dialog.showModal()

        return () =>
        {
            if (dialog.open)
            {
                dialog.close()
            }
        }
    }


    /**
     *  Escape (or a platform "close"): treated like the secondary action, so the parent stays in control of closing.
     */
    function onCancel(event: Event): void
    {
        event.preventDefault()
        secondaryAction()
    }


    /**
     *  A tap on the backdrop lands on the `<dialog>` itself; a tap on the content lands on `dialog-content`.
     */
    function onClick(event: MouseEvent): void
    {
        if (event.target === event.currentTarget)
        {
            secondaryAction()
        }
    }
</script>



<dialog
    class           = {[ "app-dialog", class_name ]}
    aria-labelledby = "{ id }-title"
    oncancel        = { onCancel }
    onclick         = { onClick }
    {@attach openModal}
>
    <dialog-content>
        <h2 class = "title" id = "{ id }-title">{ title }</h2>
        <p class = "message">{ message }</p>

        {@render children?.()}

        <buttons-wrapper>
            <Button
                size     = "sm"
                emphasis = "brand"
                onclick  = { secondaryAction }
            >
                { secondary_action_text }
            </Button>

            <Button
                size    = "sm"
                onclick = { primaryAction }
            >
                { primary_action_text }
            </Button>
        </buttons-wrapper>
    </dialog-content>
</dialog>



<style>
    dialog.app-dialog
    {
        /* the browser's dialog defaults: border, padding, colours */
        border:           none;
        padding:          0;
        color:            inherit;
        background-color: var(--bg-surface-raised);
        border-radius:    24px;
        width:            min(100% - 2 * var(--space-06), 400px);
        max-width:        none;

        &::backdrop
        {
            background-color: var(--bg-overlay-scrim);
        }

        dialog-content
        {
            display:        flex;
            flex-direction: column;
            gap:            var(--space-04);
            padding:        var(--space-06);
        }

        h2.title
        {
            font: var(--typography-heading-md);
        }

        buttons-wrapper
        {
            display:         flex;
            flex-direction:  row;
            justify-content: flex-end;
            gap:             var(--space-02);
            padding-top:     var(--space-02);
        }
    }
</style>
