import { Capacitor }      from "@capacitor/core"
import { registerPlugin } from "@capacitor/core"



export type HapticType = "key" | "tick" | "segment" | "confirm" | "reject"

interface FeedbackPlugin
{
    haptic(options: { type: HapticType }): Promise<{ performed: boolean }>
    click(): Promise<void>
}



const plugin = registerPlugin<FeedbackPlugin>("Feedback")



export const NativeFeedback = {
    /**
     *  Native button press: the system click sound, like `View.performClick()`. No haptic.
     */
    async press(): Promise<void>
    {
        if (!Capacitor.isPluginAvailable("Feedback"))
        {
            return
        }

        await plugin.click()
    },


    /**
     *  A deliberate haptic, for moments that deserve one (long press, toggle, confirm, reject).
     */
    async haptic(type: HapticType): Promise<void>
    {
        if (!Capacitor.isPluginAvailable("Feedback"))
        {
            return
        }

        await plugin.haptic({ type })
    },
}
