package dev.jovanni0.sanctum.server.authorization

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import dev.jovanni0.sanctum.server.error.ForbiddenException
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
 *  Holds the configuration data for the plugin.
 */
class RoleAuthorizationConfig
{
    lateinit var required_role: AccountRole
}


/**
 *  Plugin that checks the principal's role matches the required role.
 */
val RoleAuthorization = createRouteScopedPlugin("RoleAuthorization", ::RoleAuthorizationConfig)
{
    val required_role = pluginConfig.required_role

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

        if (principal.role != required_role)
        {
            throw ForbiddenException()
        }
    }
}



/**
 *  Creates an invisible child route, installs the `RoleAuthorization` plugin on it, and lets you declare routes inside.
 */
fun Route.requireRole(role: AccountRole, build: Route.() -> Unit): Route
{
    val route = createChild(object : RouteSelector()
    {
        override suspend fun evaluate(context: RoutingResolveContext, segmentIndex: Int): RouteSelectorEvaluation
        {
            return RouteSelectorEvaluation.Transparent
        }

        override fun toString(): String = "(requireRole $role)"
    })

    route.install(RoleAuthorization)
    {
        required_role = role
    }
    route.build()

    return route
}
