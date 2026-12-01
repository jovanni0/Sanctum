import type { Session } from "#lib/core/session/session.ts"



/**
 *  Where a route must send the user, given the session. `null` when the route is allowed.
 */
export function guardRedirect(route_id: string | null, session: Session["kind"]): string | null
{
    if (route_id?.startsWith("/dev") === true)
        return null

    const is_onboarding = route_id?.startsWith("/(onboarding)") === true

    if (is_onboarding)
        return session === "authenticated" ? "/" : null

    switch (session)
    {
        case "none":          return "/welcome"
        case "connected":     return "/login"
        case "authenticated": return null
    }
}
