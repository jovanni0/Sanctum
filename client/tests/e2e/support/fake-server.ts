import type { Page }            from "@playwright/test"
import type { Route }           from "@playwright/test"
import type { SavedSession }    from "#lib/core/session/preferences-session-storage.ts"
import type { Session }         from "#lib/core/session/session.ts"
import type { ErrorResponse }   from "#lib/core/http/api-error.ts"
import type { ErrorCode }       from "#lib/core/http/api-error.ts"
import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import type { LoginResponse }   from "#lib/features/authentication/authentication-dtos.ts"
import      { LoginPage }       from "../pages/login-page.ts"



export const FAKE_SERVER: Session.ServerInfo = {
    base_url: "http://192.168.1.100:7490",
    name: "Fake Server",
}

export const ACCOUNT: AccountResponse = {
    id:                   "00000000-0000-0000-0000-000000000001",
    username:             "playwright",
    display_name:         "Playwright",
    role:                 "USER",
    password_changed_at:  "2026-01-01T00:00:00Z",
    created_at:           "2026-01-01T00:00:00Z",
    status:               "ACTIVE",
    must_change_password: false,
}

/**
 *  The server runs on another origin then the app, so the browser still checks CORS.
 */
const CORS = {
    "access-control-allow-origin":  "*",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE",
}



export const FakeServer =
{
    /**
     *  Puts the fake server in front of the app. Any test that does not answer explicitly gets a 404.
     *  The app starts with no session, like on first launch.
     */
    async start(page: Page): Promise<void>
    {
        await page.route(
            `${ FAKE_SERVER.base_url }/**`,
            route => FakeServer.reply(route, 404, { error: "NOT_FOUND", message: "" })
        )
    },

    /**
     *  Like `start`, but the app is already connected to the fake server.
     *  Only when nothing is stored, so it does not undo a login.
     */
    async connect(page: Page): Promise<void>
    {
        await page.addInitScript(server =>
        {
            const key = "CapacitorStorage.preferences-session"

            if (localStorage.getItem(key) === null)
            {
                localStorage.setItem(key, JSON.stringify({
                    version: 1,
                    session: { kind: "connected", server }
                } satisfies SavedSession))
            }
        }, FAKE_SERVER)

        await page.route(
        `${ FAKE_SERVER.base_url }/**`,
            route => FakeServer.reply(route, 404, { error: "NOT_FOUND", message: "" })
        )
    },

    async signIn(page: Page, account = ACCOUNT)
    {
        await FakeServer.connect(page)
        await FakeServer.respond(page, "POST", "/auth/login", 200, { token: "token-1" } satisfies LoginResponse)
        await FakeServer.respond(page, "GET", "/accounts/me", 200, account)

        await page.goto("/")
        await new LoginPage(page).logIn("playwright", "password")
    },

    /**
     *  Answers one endpoint. Registered later the `connect` so it wins over the 404 fallback.
     */
    async respond(page: Page, method: "GET" | "POST" | "PUT" | "DELETE", path: string, status: number, body: unknown): Promise<void>
    {
        await page.route(`${ FAKE_SERVER.base_url }${ path }`, async route =>
        {
            const request_method = route.request().method()

            if (request_method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS })
            if (request_method !== method)    return route.fallback()

            await FakeServer.reply(route, status, body)
        })
    },

    /**
     *  Answers one endpoint with an error, in the shape the real server uses.
     */
    async fail(page: Page, method: "GET" | "POST" | "PUT" | "DELETE", path: string, status: number, code: ErrorCode)
    {
        await FakeServer.respond(page, method, path, status, { error: code, message: ""} satisfies ErrorResponse)
    },

    /**
     *  Replies to one request on that route.
     */
    async reply(route: Route, status: number, body: unknown)
    {
        if (route.request().method() === "OPTIONS")
        {
            return route.fulfill({ status: 204, headers: CORS })
        }

        return route.fulfill({ status, headers: CORS, json: body })
    },
}
