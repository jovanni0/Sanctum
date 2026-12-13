import type { AccountResponse }        from "#lib/features/account/account-dtos.ts"
import type { PasswordUpdateResponse } from "#lib/features/account/account-dtos.ts"
import      { test }                   from "@playwright/test"
import      { expect }                 from "@playwright/test"
import      { FakeServer }             from "./support/fake-server.ts"
import      { ACCOUNT }                from "./support/fake-server.ts"
import      { NewPasswordPage }        from "./pages/new-password-page.ts"
import      { NewPassword }            from "#lib/features/authentication/new-password.ts"



test.beforeEach(async ({ page }) =>
{
    await FakeServer.signIn(page, { ...ACCOUNT, must_change_password: true } satisfies AccountResponse)
})


test("a temporary password forces you to change it", async ({ page }) =>
{
    /**
     *  An account with a reset password is navigated to `/new-password`.
     */
    await expect(page).toHaveURL("/new-password")

    /**
     *  You cannot navigate outside the page.
     */
    await page.goto("/")
    await expect(page).toHaveURL("/new-password")

    await FakeServer.respond(page, "POST", "/accounts/me/password/complete-reset", 200, { token: "token-1", account: ACCOUNT } satisfies PasswordUpdateResponse)

    await new NewPasswordPage(page).change("password")
    await expect(page).toHaveURL("/settings")
})


test("you can sign out when forces to change the password", async ({ page }) =>
{
    await page.getByRole("button", { name: "Sign out", exact: true }).click()

    await expect(page).toHaveURL("/login")
})


test("a failure during password change remains on the \"/new-password\" page", async ({ page }) =>
{
    const new_password_page = new NewPasswordPage(page)

    /**
     *  An invalid password becomes a field error message.
     */
    await new_password_page.change("123")
    await expect(new_password_page.password).toHaveAccessibleErrorMessage(`Use at least ${NewPassword.min_length} characters.`)

    await FakeServer.fail(page, "POST", "/accounts/me/password/complete-reset", 403, "PASSWORD_INVALID")

    /**
     *  The temporary code cannot be the password.
     */
    await new_password_page.change("password")
    await expect(new_password_page.password).toHaveAccessibleErrorMessage("Pick a password different from the temporary one.")

    await FakeServer.fail(page, "POST", "/accounts/me/password/complete-reset", 403, "INTERNAL")

    /**
     *  A server error appears as a snackbar message.
     */
    await new_password_page.change("password")
    await expect(page.locator("snack-bar")).toContainText("Something went wrong.")
})
