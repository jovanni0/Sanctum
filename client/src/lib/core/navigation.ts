import type { AfterNavigate } from "$app/navigation"
import type { goto }          from "$app/navigation"



type NavigationMode = "push" | "replace" | "reset"

interface NavigationDeps
{
    readonly exitApp:    () => Promise<void>
    readonly navigateTo: typeof goto
    readonly page:       { readonly state: App.PageState }
    readonly history:    { back(): void }
}



export class Navigation
{
    private depth = 0
    private pending_mode: NavigationMode = "push"

    private readonly deps: NavigationDeps



    public constructor(deps: NavigationDeps)
    {
        this.deps = deps
    }


    /**
     *  Goes to the specified URL.
     */
    public async goTo(url: string, should_replace = false): Promise<void>
    {
        await this.navigate(url, should_replace ? "replace" : "push")
    }


    /**
     *  Goes back one page in history.
     *  If there is no history, navigates to `fallback_url` and replaces the current entry.
     */
    public async goBack(fallback_url: string | null = null): Promise<void>
    {
        if (this.depth > 0)
        {
            this.deps.history.back()
        }
        else if (fallback_url !== null)
        {
            await this.navigate(fallback_url, "replace")
        }
    }


    /**
     *  Replaces the current entry with `url` and makes it the root: going back from it exits the app.
     */
    public async resetTo(url: string): Promise<void>
    {
        await this.navigate(url, "reset")
    }


    /**
     *  Updates the nav stack depth after a navigation.
     *  Handles both `Navigation.goTo()` and native `href` navigations.
     */
    public onNavigated(navigation: AfterNavigate): void
    {
        // overlays are tracked through `page.state`, not depth
        if (navigation.shallow)
        {
            return
        }

        switch (navigation.type)
        {
            case "enter":
            {
                this.depth = 0
                break
            }

            case "popstate":
            {
                this.depth = Math.max(0, this.depth + navigation.delta)
                break
            }

            case "link":
            {
                this.depth++
                break
            }

            case "goto":
            {
                if (this.pending_mode === "reset")
                {
                    this.depth = 0
                }
                else if (this.pending_mode === "push")
                {
                    this.depth++
                }
                break
            }

            case "form": break
        }

        this.pending_mode = "push"
    }


    /**
     *  Handles native platforms (Android) back actions.
     */
    public async onNativeBack(): Promise<void>
    {
        if (this.isOverlayOpen())
        {
            this.deps.history.back()
        }
        else if (this.depth === 0)
        {
            await this.deps.exitApp()
        }
        else
        {
            await this.goBack()
        }
    }


    /**
     *  Opens an overlay as a shallow history entry, without navigating.
     *  Allows the back event to close the overlay when one is open.
     */
    public async openOverlay(state: App.PageState): Promise<void>
    {
        await this.deps.navigateTo("", { state, shallow: true })
    }


    /**
     *  Closes the overlay opened with `openOverlay`. Does nothing when none is open.
     */
    public closeOverlay(): void
    {
        if (this.isOverlayOpen())
        {
            this.deps.history.back()
        }
    }


    /**
     *  Returns `true` if an overlay was opened with `openOverlay`, else `false`.
     */
    public isOverlayOpen(): boolean
    {
        return Object.keys(this.deps.page.state).length > 0
    }


    private async navigate(url: string, mode: NavigationMode): Promise<void>
    {
        this.pending_mode = mode

        await this.deps.navigateTo(url, { replace: mode !== "push" })
    }
}
