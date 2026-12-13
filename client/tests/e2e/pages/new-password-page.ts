import type { Locator } from "@playwright/test"
import type { Page }    from "@playwright/test"


export class NewPasswordPage
{
    public readonly password:   Locator
    public readonly change_btn: Locator


    public constructor(page: Page)
    {
        this.password   = page.getByLabel("New password")
        this.change_btn = page.getByRole("button", { name: "Change password", exact: true })
    }


    public async change(password: string)
    {
        await this.password.fill(password)
        await this.change_btn.click()
    }
}
