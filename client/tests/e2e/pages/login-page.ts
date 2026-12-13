import type { Page }    from "@playwright/test"
import type { Locator } from "@playwright/test"


export class LoginPage
{
    public readonly username:   Locator
    public readonly password:   Locator
    public readonly log_in_btn: Locator


    public constructor(page: Page)
    {
        this.username = page
            .getByRole("group", { name: "Username" })
            .getByRole("textbox")
        this.password = page.getByLabel("Password")
        this.log_in_btn = page.getByRole("button", { name: "Log in", exact: true })
    }


    public async logIn(username: string, password: string): Promise<void>
    {
        await this.username.fill(username)
        await this.password.fill(password)
        await this.log_in_btn.click()
    }
}
