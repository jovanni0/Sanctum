<script lang="ts">
    import Button     from "@sanctum/ui/components/button.svelte"
    import IconButton from "@sanctum/ui/components/icon-button.svelte"
    import TextInput  from "@sanctum/ui/components/text-input.svelte"
    import ChevronRight from "@sanctum/ui/icons/chevron-right.svelte"
    import Snackbar     from "@sanctum/ui/components/snackbar.svelte"
    import ListItem     from "@sanctum/ui/components/list-item-2.svelte"


    function test(): void
    {
        console.log("test")
    }


    const BUTTON_EMPHASIS      = ["filled", "brand"] as const
    const BUTTON_SIZE          = ["md", "sm"] as const
    const BUTTON_STATE         = ["default", "loading", "disabled"] as const
    const ICON_BUTTON_EMPHASIS = ["tonal", "plain"] as const

    const INPUT_STATES = ["default", "focus", "error", "warning", "disabled"] as const
    const CONTENTS     = ["empty", "filled"] as const

    const SNACKBAR_ACTION = ["none", "text", "dismiss"] as const

    const LIST_CAPTION  = ["Caption", undefined] as const
    const LIST_EMPHASIS = ["plain", "danger"] as const
    const LIST_ACTION   = [test, undefined] as const
</script>



<page-wrapper>
    <section>
        <h2>Button</h2>
        <table>
            <thead>
                <tr>
                    <th></th>
                    {#each BUTTON_STATE as state (state)}
                        <th>{ state }</th>
                    {/each}
                </tr>
            </thead>
            <tbody>
                {#each BUTTON_EMPHASIS as emphasis (emphasis)}
                    {#each BUTTON_SIZE as size (size)}
                        <tr>
                            <th>{ emphasis } / { size }</th>
                            {#each BUTTON_STATE as state (state)}
                                <td><Button {emphasis} {size} {state}>Label</Button></td>
                            {/each}
                        </tr>
                    {/each}
                {/each}
            </tbody>
        </table>
    </section>

    <section>
        <h2>Text input</h2>
        <table>
            <thead>
            <tr>
                <th></th>
                {#each CONTENTS as content (content)}
                    <th>{ content }</th>
                {/each}
            </tr>
            </thead>
            <tbody>
            {#each INPUT_STATES as state (state)}
                <tr>
                    <th>{ state }</th>
                    {#each CONTENTS as content (content)}
                        <td>
                            <TextInput
                                label        = "Label"
                                placeholder  = "Placeholder..."
                                value        = { content === "filled" ? "Value" : "" }
                                error        = { state === "error" ? "Error message." : undefined }
                                warning      = { state === "warning" ? "Warning message." : undefined }
                                disabled     = { state === "disabled" }
                                data-preview = { state === "focus" ? "focus" : undefined }
                            />
                        </td>
                    {/each}
                </tr>
            {/each}
            </tbody>
        </table>
    </section>

    <section>
        <h2>Icon Button</h2>
        <table>
            <thead>
            <tr>
                <th></th>
                {#each BUTTON_STATE as state (state)}
                    <th>{ state }</th>
                {/each}
            </tr>
            </thead>
            <tbody>
            {#each ICON_BUTTON_EMPHASIS as emphasis (emphasis)}
                {#each BUTTON_SIZE as size (size)}
                    <tr>
                        <th>{ emphasis } / { size }</th>
                        {#each BUTTON_STATE as state (state)}
                            <td><IconButton {emphasis} {size} {state}><ChevronRight/></IconButton></td>
                        {/each}
                    </tr>
                {/each}
            {/each}
            </tbody>
        </table>
    </section>

    <section>
        <h2>Snackbar</h2>
        {#each SNACKBAR_ACTION as action (action)}
            <Snackbar
                message = "Snackbar message"
                action_type = { action }
                action_text = "Button"
            />
        {/each}
    </section>

    <section>
        <h2>List Item</h2>
        <table>
            <thead>
            <tr>
                <th></th>
                {#each LIST_ACTION as action (action)}
                    {#each LIST_CAPTION as caption (caption)}
                        <th>{ action } / { caption }</th>
                    {/each}
                {/each}
            </tr>
            </thead>
            <tbody>
            {#each LIST_CAPTION as caption (caption)}
                {#each LIST_ACTION as action (action)}
                    <tr>
                        <th>{ caption } / { action }</th>
                        {#each LIST_EMPHASIS as emphasis (emphasis)}
                            <td>
                                <ListItem
                                    title = "Title"
                                    {caption}
                                    {emphasis}
                                    href = { undefined }
                                    onclick = { action }
                                ></ListItem>
                            </td>
                        {/each}
                    </tr>
                {/each}
            {/each}
            </tbody>
        </table>
    </section>
</page-wrapper>



<style>
    page-wrapper
    {
        display: flex;
        flex-direction: column;
        overflow: auto;
        height: 100vh;
    }
</style>
