import type { Attachment } from "svelte/attachments"
import      "./ripple.css"



interface RippleOptions
{
    /**
     *  Wait this long before showing the ripple, cancelling it if the pointer moves (a scroll). Use inside
     *  scrolling containers. Default `0`: the ripple starts on pointer down.
     */
    delay_ms?: number
}

/**
 *  The press in progress: `pending` while waiting out the delay, `active` once its ripple is shown.
 */
type Press =
    | { phase: "pending", ripple: HTMLSpanElement, start_x: number, start_y: number, timer: ReturnType<typeof setTimeout> }
    | { phase: "active",  ripple: HTMLSpanElement }



const MOVE_SLOP_PX = 8
const IGNORED      = ":disabled, [aria-disabled='true'], [aria-busy='true']"



class RippleController
{
    private readonly host:     HTMLElement
    private readonly delay_ms: number

    private press: Press | null = null



    /**
     *  Starts listening for presses on `host`.
     */
    public constructor(host: HTMLElement, options: RippleOptions)
    {
        this.host     = host
        this.delay_ms = options.delay_ms ?? 0

        host.classList.add("ripple-host")

        host.addEventListener("pointerdown",   this.onPointerDown)
        host.addEventListener("pointermove",   this.onPointerMove)
        host.addEventListener("pointerup",     this.onPointerUp)
        host.addEventListener("pointercancel", this.onPointerCancel)
        host.addEventListener("pointerleave",  this.onPointerCancel)
    }


    /**
     *  Stops listening and ends any press in progress: a pending ripple is dropped, a shown one fades out.
     */
    public dispose(): void
    {
        this.endPress(false)

        this.host.removeEventListener("pointerdown",   this.onPointerDown)
        this.host.removeEventListener("pointermove",   this.onPointerMove)
        this.host.removeEventListener("pointerup",     this.onPointerUp)
        this.host.removeEventListener("pointercancel", this.onPointerCancel)
        this.host.removeEventListener("pointerleave",  this.onPointerCancel)

        this.host.classList.remove("ripple-host")
    }


    private readonly onPointerDown = (event: PointerEvent): void =>
    {
        this.endPress(false)

        if (this.host.matches(IGNORED))
        {
            return
        }

        const ripple = this.createRipple(event)

        if (this.delay_ms <= 0)
        {
            this.host.appendChild(ripple)
            this.press = { phase: "active", ripple }

            return
        }

        const timer = setTimeout(() =>
        {
            if (this.press?.phase !== "pending" || this.press.ripple !== ripple)
            {
                return
            }

            this.host.appendChild(ripple)
            this.press = { phase: "active", ripple }
        }, this.delay_ms)

        this.press = { phase: "pending", ripple, start_x: event.clientX, start_y: event.clientY, timer }
    }


    /**
     *  Moving past the slop while pending is a scroll: the press never happens.
     */
    private readonly onPointerMove = (event: PointerEvent): void =>
    {
        if (this.press?.phase !== "pending")
        {
            return
        }

        if (Math.hypot(event.clientX - this.press.start_x, event.clientY - this.press.start_y) > MOVE_SLOP_PX)
        {
            this.endPress(false)
        }
    }


    private readonly onPointerUp = (): void =>
    {
        this.endPress(true)
    }


    /**
     *  `pointercancel` (the browser took over, e.g. to scroll) and `pointerleave`: never a tap.
     */
    private readonly onPointerCancel = (): void =>
    {
        this.endPress(false)
    }


    /**
     *  Ends the current press. A shown ripple fades out (once grown), a pending one is dropped or, when
     *  `show_pending` is set (a quick tap), shown already released.
     */
    private endPress(should_show_pending: boolean): void
    {
        if (this.press === null)
        {
            return
        }

        switch (this.press.phase)
        {
            case "pending":
            {
                clearTimeout(this.press.timer)

                if (should_show_pending)
                {
                    this.press.ripple.dataset["released"] = ""
                    this.host.appendChild(this.press.ripple)
                }

                break
            }

            case "active":
            {
                this.press.ripple.dataset["released"] = ""
                break
            }
        }

        this.press = null
    }


    /**
     *  Builds a ripple for a press at the event's position. It is not attached yet.
     */
    private createRipple(event: PointerEvent): HTMLSpanElement
    {
        const box     = this.host.getBoundingClientRect()
        const click_x = event.clientX - box.left
        const click_y = event.clientY - box.top
        const radius  = Math.hypot(box.width / 2, box.height / 2)

        const ripple = document.createElement("span")

        ripple.classList.add("ripple")
        ripple.style.setProperty("--ripple-x",               `${click_x}px`)
        ripple.style.setProperty("--ripple-y",               `${click_y}px`)
        ripple.style.setProperty("--ripple-size",            `${radius * 2}px`)
        ripple.style.setProperty("--ripple-center-offset-x", `${box.width / 2 - click_x}px`)
        ripple.style.setProperty("--ripple-center-offset-y", `${box.height / 2 - click_y}px`)

        ripple.addEventListener("animationend", (animation: AnimationEvent) =>
        {
            if (animation.animationName === "ripple-grow")
            {
                ripple.dataset["grown"] = ""
            }
            else if (animation.animationName === "ripple-fade")
            {
                ripple.remove()
            }
        })

        return ripple
    }
}



export const Ripple = {
    /**
     *  Android-style touch ripple on the element. Ignores presses while the element is disabled or busy.
     */
    attach(options: RippleOptions = {}): Attachment<HTMLElement>
    {
        return (host) =>
        {
            const controller = new RippleController(host, options)

            return () => { controller.dispose() }
        }
    },
}
