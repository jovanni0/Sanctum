import type { PingResponse }      from "#lib/features/server-address/status-dtos.ts"
import type { LoginResponse }     from "#lib/features/authentication/authentication-dtos.ts"
import      { test }              from "@playwright/test"
import      { expect }            from "@playwright/test"
import      { FakeServer }        from "./support/fake-server.ts"
import      { FAKE_SERVER }       from "./support/fake-server.ts"
import      { ACCOUNT }           from "./support/fake-server.ts"
import      { ServerAddressPage } from "./pages/server-address-page.ts"
import      { LoginPage }         from "./pages/login-page.ts"



test("at first launch goes from the welcome page to logged in", async ({ page }) =>
{
    await FakeServer.start(page)
    await FakeServer.respond(page, "GET", "/ping",        200, { type: "Sanctum", name: FAKE_SERVER.name, api_version: 1 } satisfies PingResponse)
    await FakeServer.respond(page, "POST", "/auth/login", 200, { token: "token-1" } satisfies LoginResponse)
    await FakeServer.respond(page, "GET", "/accounts/me", 200, ACCOUNT)

    /**
     *  No session, the guard redirect to the welcome screen.
     */
    await page.goto("/")
    await expect(page).toHaveURL("/welcome")

    /**
     *  On web there is no discovery, so the address page opens instead.
     */
    await page.getByRole("link", { name: "Let's begin" }).click()
    await expect(page).toHaveURL("/server-address")

    /**
     *  After the address is checked with `/ping` the login screen opens.
     */
    await new ServerAddressPage(page).connectTo(FAKE_SERVER.base_url)
    await expect(page).toHaveURL("/login")

    /**
     *  DURING DEV: app redirects to the settings page and loads the account profile.
     */
    await new LoginPage(page).logIn("playwright", "password")
    await expect(page).toHaveURL("/settings")
    await expect(page.getByText(`@${ ACCOUNT.username } • ${ FAKE_SERVER.name }`)).toBeVisible()
})


test("the session survives a reload", async ({ page }) =>
{
    await FakeServer.connect(page)
    await FakeServer.respond(page, "POST", "/auth/login", 200, { token: "token-1" } satisfies LoginResponse)
    await FakeServer.respond(page, "GET", "/accounts/me", 200, ACCOUNT)

    /**
     *  The saved session was `connected` so it skipped the welcome and server selection page.
     */
    await page.goto("/")
    await expect(page).toHaveURL("/login")

    /**
     *  Log in.
     */
    await new LoginPage(page).logIn("playwright", "password")
    await expect(page).toHaveURL("/settings")
    await expect(page.getByText(`@${ ACCOUNT.username } • ${ FAKE_SERVER.name }`)).toBeVisible()

    /**
     *  After a reload the session remains `authenticated`.
     */
    await page.reload()
    await expect(page).toHaveURL("/settings")
    await expect(page.getByText(`@${ ACCOUNT.username } • ${ FAKE_SERVER.name }`)).toBeVisible()
})


test("a login failure remains on the \"/login\" page and shows an error", async ({ page }) =>
{
    await FakeServer.connect(page)
    await FakeServer.respond(page, "POST", "/auth/login", 200, "not html")
    const login_page = new LoginPage(page)

    /**
     *  A server error pops up a snackbar message.
     */
    await page.goto("/")
    await login_page.logIn("playwright", "password")
    await expect(page).toHaveURL("/login")
    await expect(page.locator("snack-bar")).toContainText("Something went wrong.")

    await FakeServer.fail(page, "POST", "/auth/login", 401, "CREDENTIALS_INVALID")

    /**
     *  Invalid credentials are shown as a field message.
     */
    await login_page.logIn("playwright", "123")
    await expect(login_page.password).toHaveAccessibleErrorMessage("Wrong username or password.")
    await expect(page.locator("snack-bar")).toBeHidden()
})
