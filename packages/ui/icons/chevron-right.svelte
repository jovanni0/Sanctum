<script lang="ts">
    import type { IconProps } from "../components/icon.ts"
    import      Icon          from "../components/icon.svelte"


    let props: IconProps = $props()
</script>



<Icon {...props}>
    <path d="m9 18 6-6-6-6"/>
</Icon>
