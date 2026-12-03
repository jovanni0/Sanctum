import type { Session } from "#lib/core/session/session.ts"



type SessionKind = Session["kind"]

export type GuardTrigger = "navigation" | "session-change"



const ALLOWED: Record<Exclude<SessionKind, "authenticated">, readonly string[]> = {
    none:      ["/(onboarding)/welcome", "/(onboarding)/server-address", "/(onboarding)/discovery"],
    connected: ["/(onboarding)/server-address", "/(onboarding)/discovery", "/(onboarding)/login", "/(onboarding)/signup"],
}

const DEFAULT_ROUTE: Record<GuardTrigger, Record<SessionKind, string>> = {
    "navigation": {
        none:          "/welcome",
        connected:     "/login",
        authenticated: "/",
    },
    "session-change": {
        none:          "/discovery",
        connected:     "/login",
        authenticated: "/",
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

    const is_onboarding = route_id?.startsWith("/(onboarding)") === true

    const is_valid = session === "authenticated"
        ? !is_onboarding
        : route_id !== null && ALLOWED[session].includes(route_id)

    return is_valid ? null : DEFAULT_ROUTE[trigger][session]
}
