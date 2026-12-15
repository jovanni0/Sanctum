package dev.jovanni0.sanctum.server.authorization

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.PasswordChangeRequiredException
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import io.ktor.server.application.createRouteScopedPlugin
import io.ktor.server.application.isHandled
import io.ktor.server.auth.AuthenticationChecked
import io.ktor.server.auth.principal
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

        // only possible when installed outside `authenticate`: a bad token was already answered by its challenge
        val principal = call.principal<AccountPrincipal>() ?: throw UnauthorizedException("token missing or invalid")

        if (principal.must_change_password)
        {
            throw PasswordChangeRequiredException()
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
