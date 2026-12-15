package dev.jovanni0.sanctum.server.authorization

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.createRouteScopedPlugin
import io.ktor.server.application.isHandled
import io.ktor.server.auth.AuthenticationChecked
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.RouteSelector
import io.ktor.server.routing.RouteSelectorEvaluation
import io.ktor.server.routing.RoutingResolveContext



/**
 *  Plugin that rejects accounts with a temporary password: they have to change it before using anything else.
 */
val PermanentPasswordAuthorization = createRouteScopedPlugin("PermanentPasswordAuthorization")
{
    on(AuthenticationChecked)
    { call ->

        if (call.isHandled)
        {
            return@on
        }

        val principal = call.principal<AccountPrincipal>()

        // only possible when installed outside `authenticate`: a bad token was already answered by its challenge
        if (principal == null)
        {
            call.respond(HttpStatusCode.Unauthorized, ErrorResponse(ErrorCode.UNAUTHORIZED, "token missing or invalid"))
            return@on
        }

        if (principal.must_change_password)
        {
            call.respond(HttpStatusCode.Forbidden, ErrorResponse(ErrorCode.PASSWORD_CHANGE_REQUIRED, "password must be changed first"))
        }
    }
}



/**
 *  Creates an invisible child route, installs the `PermanentPasswordAuthorization` plugin on it, and lets you declare routes inside.
 */
fun Route.requirePermanentPassword(build: Route.() -> Unit): Route
{
    val route = createChild(object : RouteSelector()
    {
        override suspend fun evaluate(context: RoutingResolveContext, segmentIndex: Int): RouteSelectorEvaluation
        {
            return RouteSelectorEvaluation.Transparent
        }

        override fun toString(): String = "(requirePermanentPassword)"
    })

    route.install(PermanentPasswordAuthorization)
    route.build()

    return route
}
