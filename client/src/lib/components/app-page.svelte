<script lang="ts">
    import type { Snippet } from "svelte";


    let {
        header,
        children,
        footer,
        class: class_name,
    }: {
        header?:   Snippet
        children?: Snippet
        footer?:   Snippet
        class?:    string
    } = $props()
</script>



<app-page>
    <app-header>
        {@render header?.()}
    </app-header>

    <app-body class = {[ class_name ]}>
        {@render children?.()}
    </app-body>

    <app-footer>
        {@render footer?.()}
    </app-footer>
</app-page>




<style>
    app-page
    {
        display:          flex;
        flex-direction:   column;
        position:         relative;
        width:            100%;
        height:           100%;
        box-sizing:       border-box;
        padding-top:      env(safe-area-inset-top, 0px);
        padding-bottom:   env(safe-area-inset-bottom, 0px);
        overflow:         hidden;
        background-color: var(--bg-surface-page);
        timeline-scope:   --content-scroll;

        app-header
        {
            display:            flex;
            flex-direction:     column;
            border-bottom:      1px solid transparent;
            animation:          topbar-divider linear both;
            animation-timeline: --content-scroll;
            animation-range:    0 8px;
        }

        app-body
        {
            display:        flex;
            flex-direction: column;
            flex:           1;
            min-height:     0;
            overflow-y:     auto;
            padding:        var(--space-06)
        }
    }

    @keyframes topbar-divider
    {
        from
        {
            border-bottom-color: transparent;
        }

        to
        {
            border-bottom-color: var(--text-placeholder);
        }
    }
</style>
