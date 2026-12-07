


/**
 *  App-wide snackbar for short confirmations that outlive the page that triggered them.
 */
export class SnackbarQueue
{
    private timer: ReturnType<typeof setTimeout> | null = null

    public message: string | null = $state(null)



    /**
     *  Shows the message for `duration_ms`, replacing any message already shown.
     */
    public show(message: string, duration_ms = 4000): void
    {
        this.dismiss()

        this.message = message
        this.timer = setTimeout(() =>
        {
            this.dismiss()
        }, duration_ms)
    }


    /**
     *  Hides the current message.
     */
    public dismiss(): void
    {
        if (this.timer !== null)
        {
            clearTimeout(this.timer)
            this.timer = null
        }

        this.message = null
    }
}
