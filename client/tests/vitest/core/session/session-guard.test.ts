import type { GuardTrigger }  from "#lib/core/session/session-guard.ts"
import type {AccountResponse} from "#lib/features/account/account-dtos.ts"
import type {SessionManager}  from "#lib/core/session/session-manager.ts"
import      { SessionGuard }  from "#lib/core/session/session-guard.ts"
import      { describe }      from "vitest"
import      { expect }        from "vitest"
import      { it }            from "vitest"
import      { guardRedirect } from "#lib/core/session/session-guard.ts"



type Access = Parameters<typeof guardRedirect>[1]



const TRIGGERS: GuardTrigger[] = ["navigation", "session-change"]
const SESSIONS: Access[]       = ["none", "connected", "authenticated", "suspended", "password_change"]

const DEV_ROUTES = ["/dev/components", "/dev/discovery", "/dev/login", "/dev/server-address", "/dev/signup"]
const ROUTE = {
    welcome:        "/(onboarding)/welcome",
    server_address: "/(onboarding)/server-address",
    discovery:      "/(onboarding)/discovery",
    login:          "/(onboarding)/login",
    signup:         "/(onboarding)/signup",
    home:           "/(app)",
    devices:        "/devices",
    suspended:      "/account-suspended",
    new_password:   "/new-password",
} as const



/**
 *  Every combination of the given routes and triggers, as `it.each` rows.
 */
function rows(routes: readonly string[]): [string, GuardTrigger][]
{
    return routes.flatMap(route => TRIGGERS.map((trigger): [string, GuardTrigger] => [route, trigger]))
}



describe("guardRedirect: no session", () =>
{
    it.each(rows([
        ROUTE.welcome, ROUTE.server_address, ROUTE.discovery
    ]))("%s is allowed (%s)", (route, trigger) =>
    {
        expect(guardRedirect(route, "none", trigger)).toBeNull()
    })


    it.each([
        ROUTE.login, ROUTE.signup, ROUTE.home
    ])("%s on a navigation goes to /welcome", (route) =>
    {
        expect(guardRedirect(route, "none", "navigation")).toBe("/welcome")
    })


    it.each([
        ROUTE.login, ROUTE.signup, ROUTE.home
    ])("%s on a session change goes to /discovery", (route) =>
    {
        expect(guardRedirect(route, "none", "session-change")).toBe("/discovery")
    })
})



describe("guardRedirect: connected to a server", () =>
{
    it.each(
        rows([ROUTE.server_address, ROUTE.discovery, ROUTE.login, ROUTE.signup])
    )("%s is allowed (%s)", (route, trigger) =>
    {
        expect(guardRedirect(route, "connected", trigger)).toBeNull()
    })


    it.each(
        rows([ROUTE.welcome, ROUTE.home])
    )("%s goes to /login (%s)", (route, trigger) =>
    {
        expect(guardRedirect(route, "connected", trigger)).toBe("/login")
    })
})



describe("guardRedirect: authenticated", () =>
{
    it.each(
        TRIGGERS
    )("the app is allowed (%s)", (trigger) =>
    {
        expect(guardRedirect(ROUTE.home, "authenticated", trigger)).toBeNull()
    })


    it.each(
        rows([ROUTE.welcome, ROUTE.server_address, ROUTE.discovery, ROUTE.login, ROUTE.signup])
    )("%s goes to / (%s)", (route, trigger) =>
    {
        expect(guardRedirect(route, "authenticated", trigger)).toBe("/")
    })
})



describe("guardRedirect: dev routes", () =>
{
    it.each(
        DEV_ROUTES.flatMap(route => SESSIONS.flatMap(session => TRIGGERS.map(trigger => [route, session, trigger] as const)))
    )("%s is never redirected (%s, %s)", (route, session, trigger) =>
    {
        expect(guardRedirect(route, session, trigger)).toBeNull()
    })

    it.each([
        { session: "none",          expected: "/discovery" },
        { session: "connected",     expected: "/login" },
        { session: "authenticated", expected: null },
    ] as const)("a non-dev route whose path starts with \"dev\" is guarded: \"$session\" goes to $expected", ({ session, expected }) =>
    {
        expect(guardRedirect(ROUTE.devices, session, "session-change")).toBe(expected)
    })
})



describe("guardRedirect: unknown routes (no matching page, route id null)", () =>
{
    it("without a session, a navigation goes to /welcome", () =>
    {
        expect(guardRedirect(null, "none", "navigation")).toBe("/welcome")
    })


    it("without a session, a session change goes to /discovery", () =>
    {
        expect(guardRedirect(null, "none", "session-change")).toBe("/discovery")
    })


    it.each(
        TRIGGERS
    )("connected, it goes to /login (%s)", (trigger) =>
    {
        expect(guardRedirect(null, "connected", trigger)).toBe("/login")
    })


    it.each(
        TRIGGERS
    )("authenticated, it isn't redirected, so the 404 page shows (%s)", (trigger) =>
    {
        expect(guardRedirect(null, "authenticated", trigger)).toBeNull()
    })
})


describe("guardRedirect: suspended", () =>
{
    it.each(
        TRIGGERS
    )("/account-suspended is allowed (%s)", (trigger) =>
    {
        expect(guardRedirect(ROUTE.suspended, "suspended", trigger)).toBeNull()
    })


    it.each(
        rows([ROUTE.welcome, ROUTE.server_address, ROUTE.discovery, ROUTE.login, ROUTE.signup, ROUTE.home, ROUTE.devices])
    )("%s goes to /account-suspended (%s)", (route, trigger) =>
    {
        expect(guardRedirect(route, "suspended", trigger)).toBe("/account-suspended")
    })


    it.each(
        TRIGGERS
    )("an unknown route goes to /account-suspended (%s)", (trigger) =>
    {
        expect(guardRedirect(null, "suspended", trigger)).toBe("/account-suspended")
    })


    it.each(
        TRIGGERS
    )("an active user on /account-suspended goes to / (%s)", (trigger) =>
    {
        expect(guardRedirect(ROUTE.suspended, "authenticated", trigger)).toBe("/")
    })
})



describe("guardRedirect: temporary password", () =>
{
    it.each(
        TRIGGERS
    )("/new-password is allowed (%s)", (trigger) =>
    {
        expect(guardRedirect(ROUTE.new_password, "password_change", trigger)).toBeNull()
    })


    it.each(
        rows([ROUTE.welcome, ROUTE.server_address, ROUTE.discovery, ROUTE.login, ROUTE.signup, ROUTE.home, ROUTE.devices, ROUTE.suspended])
    )("%s goes to /new-password (%s)", (route, trigger) =>
    {
        expect(guardRedirect(route, "password_change", trigger)).toBe("/new-password")
    })


    it.each(
        TRIGGERS
    )("an unknown route goes to /new-password (%s)", (trigger) =>
    {
        expect(guardRedirect(null, "password_change", trigger)).toBe("/new-password")
    })


    it.each(
        TRIGGERS
    )("an active user on /new-password goes to / (%s)", (trigger) =>
    {
        expect(guardRedirect(ROUTE.new_password, "authenticated", trigger)).toBe("/")
    })


    it.each(
        TRIGGERS
    )("a suspended user on /new-password goes to /account-suspended (%s)", (trigger) =>
    {
        expect(guardRedirect(ROUTE.new_password, "suspended", trigger)).toBe("/account-suspended")
    })
})



describe("SessionGuard.access", () =>
{
    const SERVER = { base_url: "http://10.10.10.10:7490", name: "NAS" }
    const USER: AccountResponse = {
        id:                   "00000000-0000-0000-0000-000000000001",
        username:             "reader",
        display_name:         "Reader",
        role:                 "USER",
        password_changed_at:  "2026-01-01T00:00:00Z",
        created_at:           "2026-01-01T00:00:00Z",
        status:               "ACTIVE",
        must_change_password: false,
    }

    /**
     *  Converts the session object into a session manager object.
     */
    function sessionAsManager(current: SessionManager["current"]): SessionManager
    {
        return { current } as unknown as SessionManager
    }


    it("an authenticated, suspended user is \"suspended\"", () =>
    {
        const session = sessionAsManager({ kind: "authenticated", server: SERVER, token: "t", user: { ...USER, status: "SUSPENDED" } })

        expect(SessionGuard.access(session)).toBe("suspended")
    })


    it("an authenticated, active user is \"authenticated\"", () =>
    {
        const session = sessionAsManager({ kind: "authenticated", server: SERVER, token: "t", user: USER })

        expect(SessionGuard.access(session)).toBe("authenticated")
    })


    it.each([
        { kind: "none" },
        { kind: "connected", server: SERVER },
    ] as const)("a \"$kind\" session keeps its kind", (current) =>
    {
        expect(SessionGuard.access(sessionAsManager(current))).toBe(current.kind)
    })


    it("an authenticated user with a temporary password is \"password_change\"", () =>
    {
        const session = sessionAsManager({ kind: "authenticated", server: SERVER, token: "t", user: { ...USER, must_change_password: true } })

        expect(SessionGuard.access(session)).toBe("password_change")
    })


    it("a suspended user with a temporary password is \"suspended\"", () =>
    {
        const session = sessionAsManager({ kind: "authenticated", server: SERVER, token: "t", user: { ...USER, status: "SUSPENDED", must_change_password: true } })

        expect(SessionGuard.access(session)).toBe("suspended")
    })
})
