<script lang="ts">
    import type { IconProps} from "../components/icon.ts"
    import      Icon         from "../components/icon.svelte"


    let props: IconProps = $props()
</script>



<Icon {...props}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
</Icon>
