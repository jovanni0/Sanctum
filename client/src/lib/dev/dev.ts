import { dev } from "$app/env"



export const Dev = {
    /**
     *  True when the page runs as a dev gallery scenario (`?scenario=...` in a dev build). Scenario pages inject
     *  their own fake session and network, so app-wide logic that reads the real session (the session guard) must
     *  leave them alone. Always false in production builds.
     */
    isScenario(url: { readonly searchParams: { has(name: string): boolean } }): boolean
    {
        return dev && url.searchParams.has("scenario")
    },


    /**
     *  Shows a message in a modal dialog inside the current document (so inside its iframe, not over the whole tab).
     *  Closes on click or Escape, then removes itself.
     */
    showPopover(message: string): void
    {
        const dialog = document.createElement("dialog")

        dialog.textContent   = message
        dialog.style.cssText = `
            padding:       16px 20px;
            border:        none;
            border-radius: 12px;
            background:    rgb(0 0 0 / 85%);
            color:         white;
            font:          14px/1.4 monospace;
        `

        dialog.addEventListener("click", () => { dialog.close() })
        dialog.addEventListener("close", () => { dialog.remove() })

        document.body.append(dialog)
        dialog.showModal()
    }
}
