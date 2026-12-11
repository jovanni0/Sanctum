import type { Session }        from "#lib/core/session/session.ts"
import type { SessionManager } from "#lib/core/session/session-manager.ts"



type SessionKind = Session["kind"] | "suspended" | "password_change"

export type GuardTrigger = "navigation" | "session-change"



const ALLOWED: Record<Exclude<SessionKind, "authenticated">, readonly string[]> = {
    none:            ["/(onboarding)/welcome", "/(onboarding)/server-address", "/(onboarding)/discovery"],
    connected:       ["/(onboarding)/server-address", "/(onboarding)/discovery", "/(onboarding)/login", "/(onboarding)/signup"],
    suspended:       ["/account-suspended"],
    password_change: ["/new-password"]
}

const DEFAULT_ROUTE: Record<GuardTrigger, Record<SessionKind, string>> = {
    "navigation": {
        none:            "/welcome",
        connected:       "/login",
        authenticated:   "/",
        suspended:       "/account-suspended",
        password_change: "/new-password",
    },
    "session-change": {
        none:            "/discovery",
        connected:       "/login",
        authenticated:   "/",
        suspended:       "/account-suspended",
        password_change: "/new-password",
    },
}



/**
 *  Where a route must send the user, given the session. `null` when the route is allowed.
 */
export function guardRedirect(route_id: string | null, session: SessionKind, trigger: GuardTrigger): string | null
{
    if (route_id?.startsWith("/dev/") === true)
    {
        return null
    }

    const is_onboarding        = route_id?.startsWith("/(onboarding)") === true
    const is_suspended         = route_id !== null && ALLOWED.suspended.includes(route_id)
    const does_change_password = route_id !== null && ALLOWED.password_change.includes(route_id)

    const is_valid = session === "authenticated"
        ? !is_onboarding && !is_suspended && !does_change_password
        : route_id !== null && ALLOWED[session].includes(route_id)

    return is_valid ? null : DEFAULT_ROUTE[trigger][session]
}



export const SessionGuard =
{
    access: (session_manager: SessionManager) =>
    {
        return session_manager.current.kind === "authenticated" && session_manager.current.user.status === "SUSPENDED"
            ? "suspended"
            : session_manager.current.kind === "authenticated" && session_manager.current.user.must_change_password
            ? "password_change"
            : session_manager.current.kind
    }
}
