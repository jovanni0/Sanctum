import type { Page }    from "@playwright/test"
import type { Locator } from "@playwright/test"


export class ServerAddressPage
{
    public readonly address:      Locator
    public readonly continue_btn: Locator


    public constructor(page: Page)
    {
        this.address = page
            .getByRole("group", { name: "Address" })
            .getByRole("textbox")
        this.continue_btn = page.getByRole("button", { name: "Continue", exact: true })
    }


    public async connectTo(address: string): Promise<void>
    {
        await this.address.fill(address)
        await this.continue_btn.click()
    }
}
