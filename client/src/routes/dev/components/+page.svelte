<script lang="ts">
    import Button from "@sanctum/ui/components/button.svelte"


    const EMPHASIS = ["filled", "brand"] as const
    const SIZE     = ["md", "sm"] as const
    const STATE    = ["default", "loading", "disabled"] as const
</script>



<section>
    <h2>Button</h2>
    <table>
        <thead>
            <tr>
                <th></th>
                {#each STATE as state}
                    <th>{ state }</th>
                {/each}
            </tr>
        </thead>
        <tbody>
            {#each EMPHASIS as emphasis}
                {#each SIZE as size}
                    <tr>
                        <th>{ emphasis } / { size }</th>
                        {#each STATE as state}
                            <td><Button {emphasis} {size} {state}>Label</Button></td>
                        {/each}
                    </tr>
                {/each}
            {/each}
        </tbody>
    </table>
</section>
