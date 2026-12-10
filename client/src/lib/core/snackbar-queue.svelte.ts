

export type SnackbarMessage =
    | { action: "none",    message: string }
    | { action: "text",    message: string, action_text: string, onAction: () => void }
    | { action: "dismiss", message: string, onAction: () => void }



/**
 *  App-wide snackbar for short confirmations that outlive the page that triggered them.
 */
export class SnackbarQueue
{
    private timer: ReturnType<typeof setTimeout> | null = null
    private current_id = 0

    public message: SnackbarMessage | null = $state(null)



    /**
     *  Shows a plain message for `duration_ms`, replacing any message already shown.
     */
    public show(message: string, duration_ms = 4000): void
    {
        this.present({ action: "none", message }, duration_ms)
    }


    /**
     *  Shows a message with a text action (e.g. Undo). Tapping the action also closes the snackbar.
     */
    public showAction(message: string, action_text: string, onAction: () => void, duration_ms = 4000): void
    {
        const id = this.current_id + 1

        this.present({
            action:      "text",
            onAction:    () => { this.dismiss(id); onAction() },
            message,
            action_text,
        }, duration_ms)
    }


    /**
     *  Shows a message with a dismiss button.
     */
    public showDismiss(message: string, duration_ms = 4000): void
    {
        const id = this.current_id + 1

        this.present({ action: "dismiss", message, onAction: () => { this.dismiss(id) } }, duration_ms)
    }


    /**
     *  Hides the current message.
     */
    public dismiss(id: number): void
    {
        if (id !== undefined && id !== this.current_id)
        {
            return
        }

        this.clearTimer()
        this.message = null
    }


    private present(message: SnackbarMessage, duration_ms: number): void
    {
        this.clearTimer()

        const id        = ++this.current_id
        this.message    = message
        this.timer      = setTimeout(() => { this.dismiss(id) }, duration_ms)
    }


    private clearTimer(): void
    {
        if (this.timer !== null)
        {
            clearTimeout(this.timer)
            this.timer = null
        }
    }
}
