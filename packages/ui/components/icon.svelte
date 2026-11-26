<script lang="ts" module>
    export type IconProps = {
        size?:         number
        stroke_width?: number
        class?:        string
    }
</script>

<script lang="ts">
    import type { Snippet } from "svelte"


    let {
        size              = 24,
        stroke_width      = 2,
        class: class_name,
        children
    }: IconProps & {
        children?:     Snippet
    } = $props()
</script>



<svg
    width           = { size }
    height          = { size }
    viewBox         = "0 0 24 24"
    fill            = "none"
    stroke          = "currentColor"
    stroke-width    = { stroke_width }
    stroke-linecap  = "round"
    stroke-linejoin = "round"
    class           = {[ class_name ]}
    aria-hidden     = "true"
>
    {@render children?.()}
</svg>
