<script lang="ts">
    import { Avatar } from "./avatar"



    let {
        name,
        size = 40,
        class: class_name
    }: {
        name:   string
        size?:  number
        class?: string | undefined
    } = $props()


    const initials = $derived(Avatar.initials(name))
    const tone     = $derived(Avatar.tone(name))
</script>



<avatar-circle
    style       = "--avatar-size: {size}px; background-color: var(--bg-tone-{tone});"
    aria-hidden = "true"
    class       = {[ class_name ]}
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
    }
</style>
