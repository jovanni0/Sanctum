<script lang="ts">
    import type { Snippet } from "svelte"



    let {
        open,
        label,
        class: class_name,
        onclose,
        children,
    }: {
        open:     boolean
        label:    string
        class?:   string | undefined
        onclose:  () => void
        children: Snippet
    } = $props()


    let dialog:   HTMLDialogElement | undefined = $state()
    let scroller: HTMLElement       | undefined = $state()



    /**
     *  How the sheet moves when the code moves it: instantly when the user asked for less motion.
     */
    function scrollBehavior(): ScrollBehavior
    {
        return matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    }


    /**
     *  The sheet is at the "closed" snap point: only the empty space is on screen.
     */
    function isClosed(scroller: HTMLElement): boolean
    {
        return scroller.scrollTop < 1
    }


    /**
     *  Shows the dialog with the sheet below the screen, then scrolls the sheet up into view.
     */
    function show(dialog: HTMLDialogElement, scroller: HTMLElement): void
    {
        if (dialog.open)
        {
            return
        }

        dialog.showModal()
        scroller.scrollTop = 0

        // one frame later, so the browser has laid out the closed position before scrolling away from it
        requestAnimationFrame(() =>
        {
            scroller.scrollTo({ top: scroller.scrollHeight, behavior: scrollBehavior() })
        })
    }


    /**
     *  Scrolls the sheet back below the screen. The dialog closes once it gets there, in `onScrollEnd`.
     */
    function hide(dialog: HTMLDialogElement, scroller: HTMLElement): void
    {
        if (!dialog.open)
        {
            return
        }

        if (isClosed(scroller))
        {
            dialog.close()
            return
        }

        scroller.scrollTo({ top: 0, behavior: scrollBehavior() })
    }


    /**
     *  The sheet came to rest. At "closed", either the user swiped it away (ask the parent to close it),
     *  or the parent already closed it (finish by closing the dialog).
     */
    function onScrollEnd(): void
    {
        if (dialog === undefined || scroller === undefined || !isClosed(scroller))
        {
            return
        }

        if (open)
        {
            onclose()
        }
        else
        {
            dialog.close()
        }
    }


    /**
     *  Escape, or Android's "close" request: the parent decides, like every other way of closing.
     */
    function onCancel(event: Event): void
    {
        event.preventDefault()
        onclose()
    }


    $effect(() =>
    {
        if (dialog === undefined || scroller === undefined)
        {
            return
        }

        if (open)
        {
            show(dialog, scroller)
        }
        else
        {
            hide(dialog, scroller)
        }
    })
</script>



<dialog
    bind:this  = { dialog }
    class      = {[ "app-sheet", class_name ]}
    aria-label = { label }
    oncancel   = { onCancel }
>
    <sheet-scrim></sheet-scrim>

    <sheet-scroller
        bind:this   = { scroller }
        onscrollend = { onScrollEnd }
    >
        <!-- one screen of empty space: the sheet rests below it when closed. A tap here closes the sheet. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <sheet-spacer onclick = { onclose }></sheet-spacer>

        <sheet-panel>
            <button
                class      = "handle"
                type       = "button"
                aria-label = "Close"
                onclick    = { onclose }
            >
                <span></span>
            </button>

            {@render children()}
        </sheet-panel>
    </sheet-scroller>
</dialog>



<style>
    dialog.app-sheet
    {
        /* a transparent, full-screen layer: the scrim and the sheet are drawn inside it */
        width:          100%;
        height:         100dvh;
        max-width:      none;
        max-height:     none;
        margin:         0;
        padding:        0;
        border:         none;
        background:     transparent;
        color:          inherit;
        overflow:       hidden;

        /* lets the scrim, a sibling of the scroller, follow the scroller's position */
        timeline-scope: --sheet;

        &::backdrop
        {
            background: transparent;
        }

        /* fades in as the sheet rises: driven by the scroll position, no JavaScript per frame */
        sheet-scrim
        {
            position:           fixed;
            inset:              0;
            background-color:   var(--bg-overlay-scrim);
            pointer-events:     none;
            animation:          sheet-scrim linear both;
            animation-timeline: --sheet;
        }

        sheet-scroller
        {
            position:            relative;
            display:             block;
            height:              100%;
            overflow-y:          auto;
            overscroll-behavior: contain;
            scroll-snap-type:    y mandatory;
            scrollbar-width:     none;
            scroll-timeline:     --sheet y;
        }

        /* snap point "closed": scrolled to the very top */
        sheet-spacer
        {
            display:           block;
            height:            100%;
            scroll-snap-align: start;
        }

        /* snap point "open": the sheet's bottom edge on the screen's bottom edge */
        sheet-panel
        {
            display:           block;
            max-width:         640px;
            margin-inline:     auto;
            padding:           0 var(--space-06) calc(var(--space-06) + env(safe-area-inset-bottom));
            border-radius:     var(--radius-sheet) var(--radius-sheet) 0 0;
            background-color:  var(--bg-surface-raised);
            scroll-snap-align: end;
        }

        /* 48px tall: a real touch target, not just the visible bar */
        button.handle
        {
            display:         flex;
            justify-content: center;
            align-items:     center;
            width:           100%;
            height:          48px;
            padding:         0;
            border:          none;
            background:      none;

            span
            {
                width:            32px;
                height:           4px;
                border-radius:    var(--radius-pill);
                background-color: var(--text-neutral-faint);
            }
        }
    }

    @keyframes sheet-scrim
    {
        from { opacity: 0 }
        to   { opacity: 1 }
    }
</style>
