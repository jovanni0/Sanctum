import { getContext } from "svelte"
import { setContext } from "svelte"



export type FeedbackKind = "press" | "confirm" | "reject"
export type FeedbackFn   = (kind: FeedbackKind) => void



const KEY  = Symbol("sanctum.feedback")
const NONE: FeedbackFn = () => {}



export const Feedback = {
    /**
     *  Makes `fn` the press feedback for every component below the caller. Call during component init.
     */
    provide(fn: FeedbackFn): void
    {
        setContext(KEY, fn)
    },


    /**
     *  The press feedback provided by an ancestor, or a no-op when none was. Call during component init.
     */
    use(): FeedbackFn
    {
        return getContext<FeedbackFn | undefined>(KEY) ?? NONE
    },


    /**
     *  A context map for mounting a component directly (tests), as if `fn` was provided.
     */
    asContext(fn: FeedbackFn): Map<symbol, FeedbackFn>
    {
        return new Map([[KEY, fn]])
    },
}
