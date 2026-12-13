import { test }       from "@playwright/test"
import { expect }     from "@playwright/test"
import { FakeServer } from "./support/fake-server.ts"
import { ACCOUNT }    from "./support/fake-server.ts"



test.describe("dialogs are one step of history", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await FakeServer.signIn(page)
        await FakeServer.respond(page, "GET", "/accounts/me", 200, ACCOUNT)

        await page.goto("/settings")
        await page.getByRole("link", { name: /Account/ }).click()
        await expect(page).toHaveURL("/settings/account")
    })


    test("back closes the dialog and stays on the page, a second back leaves it", async ({ page }) =>
    {
        const dialog = page.getByRole("dialog", { name: "Sign out?" })

        await page.getByRole("button", { name: "Sign out", exact: true }).click()
        await expect(dialog).toBeVisible()

        await page.goBack()

        await expect(dialog).toBeHidden()
        await expect(page).toHaveURL("/settings/account")

        await page.goBack()

        await expect(page).toHaveURL("/settings")
    })


    test("closing the dialog with Escape also removes it from history", async ({ page }) =>
    {
        const dialog = page.getByRole("dialog", { name: "Sign out?" })

        await page.getByRole("button", { name: "Sign out", exact: true }).click()
        await expect(dialog).toBeVisible()

        await page.keyboard.press("Escape")
        await expect(dialog).toBeHidden()

        /**
         *  One back must leave the page: no closed dialog is left in history
         */
        await page.goBack()

        await expect(page).toHaveURL("/settings")
    })
})
