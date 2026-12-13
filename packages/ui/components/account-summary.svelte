<script lang="ts">
    import Avatar from "./avatar.svelte"


    let {
        display_name,
        username,
        is_muted = false,
    }: {
        display_name: string
        username:     string
        is_muted?:     boolean
    } = $props()
</script>


<account-summary class:muted = { is_muted }>
    <Avatar
        name     = { display_name }
        size     = { 64 }
        is_muted = { is_muted }
        class    = "account-avatar"
    />
    <p class = "display-name">{ display_name }</p>
    <p class = "username">@{ username }</p>
</account-summary>



<style>
    account-summary
    {
        display:               grid;
        grid-template-columns: auto minmax(0, 1fr);
        grid-template-areas:   "avatar display-name"
                               "avatar username";
        column-gap:             var(--space-03);
        padding-bottom:         var(--space-08);

        &.muted
        {
            p.display-name
            {
                color: var(--text-neutral-faint);
            }

            p.username
            {
                color: var(--text-neutral-faint);
            }
        }

        :global(avatar-circle.account-avatar)
        {
            grid-area: avatar;
        }

        p.display-name
        {
            grid-area: display-name;
            font:      var(--typography-heading-lg);
        }

        p.username
        {
            grid-area: username;
            font:      var(--typography-body-md);
        }
    }
</style>
