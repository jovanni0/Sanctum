<script lang="ts">
    import { Avatar } from "./avatar"



    let {
        name,
        size     = 40,
        is_muted = false,
        class: class_name
    }: {
        name:      string
        size?:     number
        is_muted?: boolean
        class?:    string | undefined
    } = $props()


    const initials   = $derived(Avatar.initials(name))
    const tone       = $derived(Avatar.tone(name))
    const background = $derived(is_muted ? "var(--bg-neutral-subtle)" : `var(--bg-tone-${tone})`)
</script>



<avatar-circle
    style       = "--avatar-size: {size}px; background-color: { background };"
    aria-hidden = "true"
    class       = {[ class_name ]}
    class:muted = { is_muted }
>
    { initials }
</avatar-circle>



<style>
    avatar-circle
    {
        display:         grid;
        place-items:     center;
        flex:            none;
        width:           var(--avatar-size);
        height:          var(--avatar-size);
        border-radius:   50%;
        font:            var(--typography-label-md);
        font-size:       calc(var(--avatar-size) * 0.4);
        line-height:     1;
        user-select:     none;

        &.muted
        {
            color:           var(--text-neutral-subtle);
        }
    }
</style>
