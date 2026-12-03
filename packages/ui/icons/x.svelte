<script lang="ts">
    import type { IconProps} from "../components/icon.ts"
    import      Icon         from "../components/icon.svelte"


    let props: IconProps = $props()
</script>



<Icon {...props}>
    <path d="M18 6 6 18"/>
    <path d="m6 6 12 12"/>
</Icon>
