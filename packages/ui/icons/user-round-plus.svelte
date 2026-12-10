<script lang="ts">
    import type { IconProps} from "../components/icon.ts"
    import      Icon         from "../components/icon.svelte"


    let props: IconProps = $props()
</script>



<Icon {...props}>
    <path d="M2 21a8 8 0 0 1 13.292-6"/>
    <circle cx="10" cy="8" r="5"/>
    <path d="M19 16v6"/>
    <path d="M22 19h-6"/>
</Icon>
