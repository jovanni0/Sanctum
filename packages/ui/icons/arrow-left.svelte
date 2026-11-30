<script lang="ts">
    import type { IconProps } from "../components/icon.svelte"
    import      Icon          from "../components/icon.svelte"


    let props: IconProps = $props()
</script>



<Icon {...props}>
    <path d="m12 19-7-7 7-7"/>
    <path d="M19 12H5"/>
</Icon>
